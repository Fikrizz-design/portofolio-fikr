import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowUpRight, FileText, Layers, Search, Sparkles, UserRound } from "lucide-react";
import { Modal } from "./Modal";
import { useResearch } from "@/context/ResearchContext";

interface SearchResult {
  id: string;
  group: string;
  title: string;
  meta: string;
  path: string;
  icon: "item" | "competency" | "slide" | "page";
}

export function GlobalSearch() {
  const { searchOpen, setSearchOpen, items, competencies, slides } = useResearch();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [searchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: SearchResult[] = [
      { id: "p-home", group: "Halaman", title: "Beranda & Konstelasi", meta: "Ringkasan ruang kerja", path: "/", icon: "page" },
      { id: "p-slide", group: "Halaman", title: "Studio Slide", meta: "Presentasi dan deck riset", path: "/slide", icon: "page" },
      { id: "p-ai", group: "Halaman", title: "Asisten AI RisetKu", meta: "Tanya jawab berbasis arsip", path: "/asisten", icon: "page" },
      { id: "p-tweb", group: "Halaman", title: "Tentang Website", meta: "Arsitektur, visi, dan privasi", path: "/tentang-website", icon: "page" },
      { id: "p-tsaya", group: "Halaman", title: "Tentang Saya", meta: "Cerita dan pendekatan riset", path: "/tentang-saya", icon: "page" },
      { id: "p-psaya", group: "Halaman", title: "Profil Saya", meta: "Identitas peneliti, afiliasi, dan CV", path: "/profil-saya", icon: "page" },
      { id: "p-pweb", group: "Halaman", title: "Profil Website", meta: "Status sistem, integrasi, dan data", path: "/profil-website", icon: "page" },
      { id: "p-sos", group: "Halaman", title: "Struktur Sosial yang Didukung", meta: "Jejaring dukungan dan kolaborasi", path: "/sosial", icon: "page" },
    ];

    const all: SearchResult[] = [
      ...items.map((i) => ({
        id: i.id,
        group: i.kind === "analisis" ? "Analisis" : i.kind === "jurnal" ? "Jurnal" : "Paper",
        title: `${i.code} · ${i.title}`,
        meta: `${i.year} · ${i.tags.join(", ")}`,
        path: `/${i.kind === "paper" ? "paper" : i.kind}?open=${encodeURIComponent(i.id)}`,
        icon: "item" as const,
      })),
      ...competencies.map((c) => ({
        id: c.id,
        group: "Kompetensi",
        title: c.name,
        meta: `${c.domain} · level ${c.level}`,
        path: `/kompetensi?focus=${encodeURIComponent(c.id)}`,
        icon: "competency" as const,
      })),
      ...slides.map((s, idx) => ({
        id: s.id,
        group: "Slide",
        title: s.title,
        meta: `Slide ${idx + 1} · ${s.eyebrow}`,
        path: `/slide?deck=${encodeURIComponent(s.deckId)}&slide=${encodeURIComponent(s.id)}`,
        icon: "slide" as const,
      })),
      ...pages,
    ];
    if (!q) return all.slice(0, 14);
    return all.filter((r) => `${r.title} ${r.meta} ${r.group}`.toLowerCase().includes(q)).slice(0, 24);
  }, [query, items, competencies, slides]);

  const go = (r: SearchResult | undefined) => {
    if (!r) return;
    navigate(r.path);
    setSearchOpen(false);
  };

  const iconFor = (type: SearchResult["icon"]) => {
    if (type === "item") return <FileText size={16} />;
    if (type === "competency") return <Sparkles size={16} />;
    if (type === "slide") return <Layers size={16} />;
    return <UserRound size={16} />;
  };

  return (
    <Modal open={searchOpen} onOpenChange={setSearchOpen} title="Cari di seluruh ruang kerja" description="Ketik judul, kode, penulis, label, kompetensi, atau nama halaman." size="lg">
      <div className="search-input-wrap">
        <Search size={19} />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(results[activeIndex]);
            }
          }}
          placeholder="Misal: jaringan, AN-01, literasi AI, profil…"
          aria-label="Kata kunci pencarian"
        />
        <kbd>ESC</kbd>
      </div>
      <div className="search-results" role="listbox" aria-label="Hasil pencarian">
        {results.length === 0 ? (
          <div className="empty-state compact">
            <p>Tidak ada hasil untuk “{query}”.</p>
            <small>Coba kata kunci yang lebih umum atau tambahkan entri baru ke arsip.</small>
          </div>
        ) : (
          results.map((r, idx) => (
            <button
              type="button"
              key={r.id}
              className={`search-result ${idx === activeIndex ? "active" : ""}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => go(r)}
            >
              <span className="search-result-icon">{iconFor(r.icon)}</span>
              <span className="search-result-text"><strong>{r.title}</strong><small>{r.group} · {r.meta}</small></span>
              <ArrowUpRight size={16} />
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}
