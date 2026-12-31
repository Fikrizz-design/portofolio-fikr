import { useEffect, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "./Modal";
import { useResearch } from "@/context/ResearchContext";
import type { ItemKind } from "@/types/research";

const STATUSES = ["Draf", "Aktif", "Terkurasi", "Preprint", "Under review", "Dipublikasikan", "Arsip"];

export function ItemFormModal() {
  const { itemModal, closeItemModal, saveItem, competencies, profile } = useResearch();
  const editing = itemModal.item;
  const [kind, setKind] = useState<ItemKind>("analisis");
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("2026");
  const [venue, setVenue] = useState("");
  const [status, setStatus] = useState("Draf");
  const [abstract, setAbstract] = useState("");
  const [methodology, setMethodology] = useState("");
  const [findings, setFindings] = useState("");
  const [tags, setTags] = useState("");
  const [doi, setDoi] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [linked, setLinked] = useState<string[]>([]);
  const [file, setFile] = useState<File | undefined>();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!itemModal.open) return;
    const k = editing?.kind ?? itemModal.kind ?? "analisis";
    setKind(k);
    setTitle(editing?.title ?? "");
    setAuthors(editing?.authors.join(", ") ?? profile.name);
    setYear(String(editing?.year ?? 2026));
    setVenue(editing?.venue ?? "");
    setStatus(editing?.status ?? "Draf");
    setAbstract(editing?.abstract ?? "");
    setMethodology(editing?.methodology ?? "");
    setFindings(editing?.findings ?? "");
    setTags(editing?.tags.join(", ") ?? "");
    setDoi(editing?.doi ?? "");
    setIsPublic(editing?.isPublic ?? false);
    setLinked(editing?.linkedCompetencies ?? []);
    setFile(undefined);
    setErrors({});
  }, [itemModal.open, editing, itemModal.kind, profile.name]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 3) nextErrors.title = "Judul minimal 3 karakter.";
    if (!Number(year) || Number(year) < 1900 || Number(year) > 2100) nextErrors.year = "Tahun harus antara 1900–2100.";
    if (abstract.trim().length < 10) nextErrors.abstract = "Tulis ringkasan atau abstrak minimal 10 karakter.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const saved = await saveItem(
        {
          kind,
          title: title.trim(),
          authors: authors.split(",").map((a) => a.trim()).filter(Boolean),
          year: Number(year),
          venue: venue.trim() || "Catatan Pribadi",
          status,
          abstract: abstract.trim(),
          methodology: methodology.trim(),
          findings: findings.trim(),
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          doi: doi.trim() || undefined,
          isPublic,
          linkedCompetencies: linked,
          filePath: editing?.filePath,
          fileUrl: editing?.fileUrl,
          fileName: editing?.fileName,
        },
        file,
        editing?.id,
      );
      toast.success(`${saved.code} berhasil ${editing ? "diperbarui" : "disimpan"}`);
      closeItemModal();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan entri.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={itemModal.open}
      onOpenChange={(o) => !o && closeItemModal()}
      title={editing ? `Sunting ${editing.code}` : "Entri baru ke arsip"}
      description="Simpan analisis, catatan jurnal, atau paper penelitian secara terstruktur."
      size="lg"
    >
      <form onSubmit={submit} className="form-stack" noValidate>
        <div className="form-grid-3">
          <label className="field">
            <span>Jenis arsip</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as ItemKind)} disabled={Boolean(editing)}>
              <option value="analisis">Analisis</option>
              <option value="jurnal">Jurnal / memo</option>
              <option value="paper">Paper penelitian</option>
            </select>
          </label>
          <label className="field">
            <span>Tahun *</span>
            <input type="number" value={year} onChange={(e) => setYear(e.target.value)} min={1900} max={2100} />
            {errors.year && <small className="field-error">{errors.year}</small>}
          </label>
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Judul *</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Dinamika jejaring informasi pada komunitas pesisir" />
          {errors.title && <small className="field-error">{errors.title}</small>}
        </label>

        <div className="form-grid-2">
          <label className="field">
            <span>Penulis (pisahkan dengan koma)</span>
            <input value={authors} onChange={(e) => setAuthors(e.target.value)} />
          </label>
          <label className="field">
            <span>Terbitan / sumber</span>
            <input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Jurnal, konferensi, atau lab" />
          </label>
        </div>

        <label className="field">
          <span>Abstrak / ringkasan *</span>
          <textarea rows={4} value={abstract} onChange={(e) => setAbstract(e.target.value)} placeholder="Apa pertanyaan, konteks, dan inti dokumen ini?" />
          {errors.abstract && <small className="field-error">{errors.abstract}</small>}
        </label>

        <div className="form-grid-2">
          <label className="field">
            <span>Metodologi</span>
            <textarea rows={3} value={methodology} onChange={(e) => setMethodology(e.target.value)} placeholder="Desain, data, teknik analisis…" />
          </label>
          <label className="field">
            <span>Temuan / catatan kunci</span>
            <textarea rows={3} value={findings} onChange={(e) => setFindings(e.target.value)} placeholder="Temuan utama, batasan, atau keputusan…" />
          </label>
        </div>

        <div className="form-grid-2">
          <label className="field">
            <span>Label / tags (pisahkan dengan koma)</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="jaringan sosial, kebijakan, NLP" />
          </label>
          {kind === "paper" ? (
            <label className="field">
              <span>DOI (tanpa https://doi.org/)</span>
              <input value={doi} onChange={(e) => setDoi(e.target.value)} placeholder="10.xxxx/xxxx" />
            </label>
          ) : (
            <div className="field">
              <span>Visibilitas</span>
              <label className="check-line">
                <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                Tandai boleh dibaca publik di Supabase
              </label>
            </div>
          )}
        </div>
        {kind === "paper" && (
          <label className="check-line">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            Tandai boleh dibaca publik di Supabase
          </label>
        )}

        <div className="field">
          <span>Kompetensi terkait</span>
          <div className="chip-picker">
            {competencies.map((c) => {
              const active = linked.includes(c.id);
              return (
                <button
                  type="button"
                  key={c.id}
                  className={`chip-toggle ${active ? "active" : ""}`}
                  onClick={() => setLinked((prev) => (active ? prev.filter((id) => id !== c.id) : [...prev, c.id]))}
                  aria-pressed={active}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <label className="file-drop">
          <Upload size={20} />
          <div>
            <strong>{file ? file.name : editing?.fileName ? `Ganti berkas (saat ini: ${editing.fileName})` : "Lampirkan PDF / dokumen (opsional)"}</strong>
            <small>PDF, DOCX, CSV, atau TXT · maks. 25 MB · diunggah ke Supabase Storage bila akun aktif</small>
          </div>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.csv,.txt"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size > 25 * 1024 * 1024) {
                toast.error("Ukuran file maksimum 25 MB.");
                e.target.value = "";
                return;
              }
              setFile(f);
            }}
          />
        </label>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={closeItemModal}>Batal</button>
          <button type="submit" className="btn btn-dark" disabled={saving}>
            {saving && <Loader2 size={16} className="spin" />}
            {editing ? "Simpan perubahan" : "Simpan ke arsip"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
