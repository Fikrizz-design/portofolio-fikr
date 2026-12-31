import { useEffect, useMemo, useState } from "react";
import { HandHeart, Network, Pencil, Plus, Search, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useResearch, type SocialDraft } from "@/context/ResearchContext";
import type { SocialConnection, SocialLayer } from "@/types/research";

const LAYERS: { key: "all" | SocialLayer; title: string; desc: string; color: string }[] = [
  { key: "all", title: "Seluruh Jejaring", desc: "Seluruh lapis dukungan sosial dan keilmuan", color: "#7fd8cc" },
  { key: "inti", title: "Lingkar Inti", desc: "Mentor, kolaborator dekat, dan rekan lapangan yang saling percaya.", color: "#7fd8cc" },
  { key: "institusi", title: "Institusional", desc: "Afiliasi, laboratorium, infrastruktur data, dan tata kelola etika.", color: "#f2b84b" },
  { key: "komunitas", title: "Komunitas Ilmiah", desc: "Asosiasi, peer review, forum metode, dan komunitas praktisi.", color: "#9cc4a8" },
  { key: "publik", title: "Publik & Kemitraan", desc: "Warga, pengambil kebijakan, media, dan mitra diseminasi.", color: "#5d80d9" },
];
const LAYER_COLOR: Record<SocialLayer, string> = { inti: "#7fd8cc", institusi: "#f2b84b", komunitas: "#9cc4a8", publik: "#5d80d9" };

function shortLabel(name: string) {
  const clean = name.replace(/^Dr\.\s*/i, "").replace(/,\s*(Ph\.D\.|M\.A\.|M\.Si\.).*/i, "");
  const words = clean.split(/\s+/).filter((w) => w.length > 1);
  const short = words.slice(0, 2).join(" ");
  return short.length > 19 ? `${short.slice(0, 18)}…` : short || clean.slice(0, 16);
}

function SocialModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: SocialConnection }) {
  const { saveSocial } = useResearch();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [organization, setOrganization] = useState("");
  const [layer, setLayer] = useState<SocialLayer>("inti");
  const [strength, setStrength] = useState(75);
  const [supportTypes, setSupportTypes] = useState("");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setRole(editing?.role ?? "");
      setOrganization(editing?.organization ?? "");
      setLayer(editing?.layer ?? "inti");
      setStrength(editing?.strength ?? 75);
      setSupportTypes(editing?.supportTypes.join(", ") ?? "");
      setNotes(editing?.notes ?? "");
      setErr("");
    }
  }, [open, editing]);

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()} title={editing ? "Sunting simpul sosial" : "Tambah simpul sosial"} description="Catat orang atau organisasi dan bentuk dukungan yang saling diberikan." size="md">
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (name.trim().length < 2 || role.trim().length < 2) { setErr("Nama dan peran wajib diisi."); return; }
        const draft: SocialDraft = { name: name.trim(), role: role.trim(), organization: organization.trim() || "Mandiri", layer, strength, supportTypes: supportTypes.split(",").map((s) => s.trim()).filter(Boolean), notes: notes.trim() };
        await saveSocial(draft, editing?.id);
        toast.success("Struktur sosial diperbarui");
        onClose();
      }} className="form-stack" noValidate>
        <label className="field"><span>Nama orang / organisasi *</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="form-grid-2">
          <label className="field"><span>Peran dalam riset *</span><input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Mentor, mitra data…" /></label>
          <label className="field"><span>Institusi / afiliasi</span><input value={organization} onChange={(e) => setOrganization(e.target.value)} /></label>
        </div>
        <div className="form-grid-2">
          <label className="field"><span>Lapis sosial</span><select value={layer} onChange={(e) => setLayer(e.target.value as SocialLayer)}>{LAYERS.filter((l) => l.key !== "all").map((l) => <option key={l.key} value={l.key}>{l.title}</option>)}</select></label>
          <label className="field"><span>Kekuatan relasi: {strength}%</span><input type="range" min={10} max={100} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="range-input" /></label>
        </div>
        <label className="field"><span>Bentuk dukungan (pisahkan koma)</span><input value={supportTypes} onChange={(e) => setSupportTypes(e.target.value)} placeholder="Review naskah, Akses data, Kolaborasi teknis" /></label>
        <label className="field"><span>Catatan hubungan</span><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        {err && <p className="field-error">{err}</p>}
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button><button type="submit" className="btn btn-dark">Simpan hubungan</button></div>
      </form>
    </Modal>
  );
}

export default function SocialStructurePage() {
  const { social, deleteSocial } = useResearch();
  const [layerFilter, setLayerFilter] = useState<"all" | SocialLayer>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(social[0]?.id || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SocialConnection | undefined>();

  const filtered = useMemo(() => social.filter((s) => {
    const matchL = layerFilter === "all" || s.layer === layerFilter;
    const q = query.trim().toLowerCase();
    return matchL && (!q || `${s.name} ${s.role} ${s.organization} ${s.supportTypes.join(" ")}`.toLowerCase().includes(q));
  }), [social, layerFilter, query]);
  const selected = social.find((s) => s.id === selectedId) || filtered[0];

  const positions = useMemo(() => {
    const map: Record<string, { x: number; y: number }> = {};
    const centers: Record<SocialLayer, { x: number; y: number }> = {
      inti: { x: 215, y: 130 }, institusi: { x: 555, y: 130 }, komunitas: { x: 215, y: 365 }, publik: { x: 555, y: 365 },
    };
    (["inti", "institusi", "komunitas", "publik"] as SocialLayer[]).forEach((layer) => {
      const group = social.filter((s) => s.layer === layer);
      group.forEach((s, i) => {
        const angle = group.length === 1 ? 0 : (i / group.length) * Math.PI * 2;
        const radius = group.length <= 2 ? 68 : 82;
        map[s.id] = { x: centers[layer].x + Math.cos(angle) * radius, y: centers[layer].y + Math.sin(angle) * radius };
      });
    });
    return map;
  }, [social]);

  const supportStats = useMemo(() => {
    const counts = new Map<string, number>();
    social.forEach((s) => s.supportTypes.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [social]);

  return (
    <div className="social-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">STRUKTUR SOSIAL YANG DIDUKUNG</span>
          <h1>Tak ada riset yang tumbuh sendirian.</h1>
          <p className="lead">Peta relasi sosial yang mendukung siklus penelitian—dari percakapan mentor di lingkar inti hingga penerimaan publik atas bukti.</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-coral" onClick={() => { setEditing(undefined); setModalOpen(true); }}><Plus size={16} /> Tambah simpul</button>
        </div>
      </header>

      <div className="social-layer-cards">
        {LAYERS.slice(1).map((l) => {
          const active = layerFilter === l.key;
          const count = social.filter((s) => s.layer === l.key).length;
          return (
            <button type="button" key={l.key} className={`social-layer-card ${active ? "active" : ""}`} onClick={() => setLayerFilter(active ? "all" : l.key)} aria-pressed={active}>
              <span className="layer-color-pill" style={{ background: l.color }}>{count} simpul</span>
              <strong>{l.title}</strong>
              <p>{l.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="social-workspace">
        <div className="social-map-panel">
          <div className="social-map-head">
            <div><span className="mono-label">PETA RELASI DUKUNGAN</span><small>{filtered.length} simpul ditampilkan</small></div>
            {layerFilter !== "all" && <button type="button" className="btn btn-outline btn-compact" onClick={() => setLayerFilter("all")}>Tampilkan semua lapis</button>}
          </div>
          <div className="social-svg-wrap">
            <svg viewBox="0 0 770 500" className="social-map-svg" role="group" aria-label="Grafik struktur sosial peneliti">
              <rect x={24} y={24} width={360} height={212} rx={10} fill="#7fd8cc" opacity={layerFilter === "all" || layerFilter === "inti" ? 0.13 : 0.03} />
              <rect x={386} y={24} width={360} height={212} rx={10} fill="#f2b84b" opacity={layerFilter === "all" || layerFilter === "institusi" ? 0.16 : 0.03} />
              <rect x={24} y={256} width={360} height={216} rx={10} fill="#9cc4a8" opacity={layerFilter === "all" || layerFilter === "komunitas" ? 0.18 : 0.03} />
              <rect x={386} y={256} width={360} height={216} rx={10} fill="#5d80d9" opacity={layerFilter === "all" || layerFilter === "publik" ? 0.14 : 0.03} />
              <text x={42} y={48} className="quadrant-label">LINGKAR INTI</text>
              <text x={436} y={48} className="quadrant-label">INSTITUSIONAL</text>
              <text x={42} y={280} className="quadrant-label">KOMUNITAS ILMIAH</text>
              <text x={436} y={280} className="quadrant-label">PUBLIK & KEMITRAAN</text>

              {social.map((s) => {
                const p = positions[s.id];
                if (!p) return null;
                const dim = layerFilter !== "all" && s.layer !== layerFilter;
                const active = selected?.id === s.id;
                return (
                  <g key={`e-${s.id}`} opacity={dim ? 0.12 : 1}>
                    <line x1={385} y1={250} x2={p.x} y2={p.y} stroke={active ? "#7fd8cc" : "#8f877c"} strokeWidth={active ? 2.4 : Math.max(0.8, s.strength / 45)} strokeDasharray={s.strength < 80 ? "5 5" : undefined} />
                  </g>
                );
              })}
              <g transform="translate(385,250)">
                <circle r={40} fill="#0f2233" stroke="#7fd8cc" strokeWidth={4} />
                <text y={-3} textAnchor="middle" fill="#7fd8cc" fontFamily="IBM Plex Mono" fontWeight="700" fontSize="11">SAYA</text>
                <text y={12} textAnchor="middle" fill="#eef4f8" fontFamily="IBM Plex Mono" fontSize="9">PENELITI</text>
              </g>
              {social.map((s) => {
                const p = positions[s.id];
                if (!p) return null;
                const dim = layerFilter !== "all" && s.layer !== layerFilter;
                const active = selected?.id === s.id;
                return (
                  <g key={s.id} transform={`translate(${p.x},${p.y})`} opacity={dim ? 0.14 : 1} className="social-graph-node" role="button" tabIndex={0} aria-label={`Pilih ${s.name}`} onClick={() => setSelectedId(s.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedId(s.id); } }}>
                    {active && <circle r={31} fill="none" stroke="#0f2233" strokeWidth={2} strokeDasharray="4 3" />}
                    <circle r={22} fill={LAYER_COLOR[s.layer]} stroke="#0f2233" strokeWidth={2} />
                    <text y={4} textAnchor="middle" fontFamily="IBM Plex Mono" fontWeight="700" fontSize="9" fill="#0f2233">{s.name.replace(/^Dr\.\s*/, "").split(" ").slice(0, 2).map((w) => w[0]).join("")}</text>
                    <rect x={-shortLabel(s.name).length * 2.7 - 4} y={26} width={shortLabel(s.name).length * 5.4 + 8} height={15} rx={3} fill="#eef4f8" fillOpacity="0.94" />
                    <text y={37} textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="600" fontSize="10.5" fill="#0f2233">{shortLabel(s.name)}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          {selected && (
            <div className="selected-social-card">
              <div className="selected-social-top">
                <span className="tag" style={{ background: LAYER_COLOR[selected.layer], borderColor: "#0f2233" }}>{LAYERS.find((l) => l.key === selected.layer)?.title}</span>
                <div className="button-row">
                  <button type="button" className="btn btn-ghost btn-compact" onClick={() => { setEditing(selected); setModalOpen(true); }}><Pencil size={14} /> Sunting</button>
                  <button type="button" className="btn btn-ghost btn-compact danger-text" onClick={() => { if (window.confirm(`Hapus ${selected.name} dari jejaring?`)) { deleteSocial(selected.id); toast.success("Simpul sosial dihapus"); } }} aria-label={`Hapus ${selected.name}`}>Hapus</button>
                </div>
              </div>
              <h3>{selected.name}</h3>
              <p className="social-role-line">{selected.role} · <b>{selected.organization}</b></p>
              <p className="social-notes">{selected.notes || "Belum ada catatan hubungan."}</p>
              <div className="social-strength"><div><span>Kekuatan keterhubungan</span><b>{selected.strength}%</b></div><div className="level-track light-track"><div style={{ width: `${selected.strength}%` }} /></div></div>
              <div className="tags-wrap">{selected.supportTypes.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
            </div>
          )}
        </div>

        <aside className="social-directory">
          <label className="catalog-search social-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, peran, bentuk dukungan…" aria-label="Cari simpul sosial" /></label>
          <div className="directory-list">
            {filtered.map((s) => (
              <button type="button" key={s.id} className={`directory-item ${selected?.id === s.id ? "active" : ""}`} onClick={() => setSelectedId(s.id)}>
                <span className="directory-dot" style={{ background: LAYER_COLOR[s.layer] }} />
                <span><strong>{s.name}</strong><small>{s.role}</small><em>{s.supportTypes.slice(0, 2).join(" · ")}</em></span>
              </button>
            ))}
            {!filtered.length && <div className="empty-state compact"><p>Tidak ada simpul yang cocok.</p></div>}
          </div>
        </aside>
      </div>

      <section className="support-section">
        <div className="support-intro">
          <HandHeart size={28} />
          <span className="eyebrow">BENTUK DUKUNGAN</span>
          <h2>Infrastruktur sosial di balik setiap naskah</h2>
          <p>Struktur sosial yang didukung di sini mencakup empat kapasitas utama: dukungan kognitif-metodologis, dukungan akses dan infrastruktur, dukungan validasi sosial melalui peer review, serta dukungan translasi kebijakan dan publik.</p>
          <div className="support-principles">
            <span><UsersRound size={16} /> Resiprositas — hubungan diberi dan diterima</span>
            <span><Network size={16} /> Keragaman lapis — menghindari gema tunggal</span>
          </div>
        </div>
        <div className="support-bars">
          <span className="mono-label">JENIS DUKUNGAN PALING BANYAK TERSEDIA</span>
          {supportStats.map(([label, count]) => (
            <div key={label} className="support-bar-row">
              <div><span>{label}</span><b>{count} simpul</b></div>
              <div className="level-track light-track"><div style={{ width: `${Math.min(100, (count / Math.max(social.length, 1)) * 140)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      <SocialModal key={`${modalOpen}-${editing?.id || "new"}`} open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} />
    </div>
  );
}
