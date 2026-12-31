import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import {
  BarChart3, BookOpen, ChevronRight, Cloud, FileText, FlaskConical, GitBranch, Info, Layers,
  Menu, Plus, Search, Sparkles, X, Network, Globe2, IdCard, Cpu,
} from "lucide-react";
import { useResearch } from "@/context/ResearchContext";
const ItemFormModal = lazy(() => import("./ItemFormModal").then((m) => ({ default: m.ItemFormModal })));
const SupabaseModal = lazy(() => import("./SupabaseModal").then((m) => ({ default: m.SupabaseModal })));
const GlobalSearch = lazy(() => import("./GlobalSearch").then((m) => ({ default: m.GlobalSearch })));

const NAV_GROUPS = [
  {
    label: "Ruang Riset",
    items: [
      { to: "/", label: "Beranda", icon: FlaskConical, end: true },
      { to: "/analisis", label: "Analisis", icon: BarChart3, badge: "analisis" },
      { to: "/jurnal", label: "Jurnal", icon: BookOpen, badge: "jurnal" },
      { to: "/paper", label: "Paper", icon: FileText, badge: "paper" },
      { to: "/slide", label: "Slide & Presentasi", icon: Layers },
    ],
  },
  {
    label: "Panggung & Dukungan",
    items: [
      { to: "/portofolio", label: "Portofolio", icon: IdCard },
      { to: "/kompetensi", label: "Kompetensi", icon: Sparkles },
      { to: "/sosial", label: "Struktur Sosial", icon: Network },
    ],
  },
  {
    label: "Tentang & Profil",
    items: [
      { to: "/tentang-website", label: "Tentang Website", icon: Globe2 },
      { to: "/tentang-saya", label: "Tentang Saya", icon: Info },
      { to: "/profil-saya", label: "Profil Saya", icon: IdCard },
      { to: "/profil-website", label: "Profil Website", icon: Cpu },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Beranda · Laboratorium Pribadi",
  "/analisis": "Arsip Analisis",
  "/jurnal": "Jurnal & Memo Riset",
  "/paper": "Paper Penelitian",
  "/slide": "Studio Slide & Presentasi",
  "/portofolio": "Portofolio",
  "/kompetensi": "Panggung Kompetensi",
  "/sosial": "Struktur Sosial yang Didukung",
  "/asisten": "Asisten AI RisetKu",
  "/tentang-website": "Tentang Website",
  "/tentang-saya": "Tentang Saya",
  "/profil-saya": "Profil Saya",
  "/profil-website": "Profil Website",
};

export function Layout({ children }: { children: ReactNode }) {
  const { items, profile, supabaseStatus, supabaseUser, setSupabaseModalOpen, openItemModal, setSearchOpen, itemModal, supabaseModalOpen, searchOpen } = useResearch();
  const [mobileMenu, setMobileMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  const countFor = (key?: string) => (key ? items.filter((i) => i.kind === key).length : undefined);
  const pageTitle = PAGE_TITLES[location.pathname] ?? "RisetKu";

  const navContent = (
    <>
      <div className="brand-block">
        <div className="brand-topline">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="32" height="32"><circle cx="9" cy="21" r="5" fill="currentColor"/><circle cx="29" cy="10" r="5" fill="currentColor"/><circle cx="30" cy="30" r="4" fill="currentColor"/><path d="M13 18L25 12M13 24L26 29M29 15L30 25" stroke="currentColor" strokeWidth="2"/></svg>
          </span>
          <span className="brand-word">RisetKu</span>
          <span className="brand-edition">v1.0</span>
        </div>
        <p>Arsip pribadi · jurnal · laboratorium pengetahuan</p>
      </div>

      <nav className="side-nav" aria-label="Navigasi utama">
        {NAV_GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            <p className="nav-group-label">{group.label}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.badge ? <em className="nav-count">{countFor(item.badge)}</em> : null}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="side-bottom">
        <button type="button" className="side-ai-card" onClick={() => { setMobileMenu(false); navigate("/asisten"); }}>
          <span className="side-ai-icon"><Sparkles size={18} /></span>
          <span><strong>Tanya RisetKu AI</strong><small>Berbasis dokumen arsip Anda</small></span>
          <ChevronRight size={16} />
        </button>
        <button type="button" className={`side-db-card ${supabaseStatus}`} onClick={() => { setMobileMenu(false); setSupabaseModalOpen(true); }}>
          <Cloud size={16} />
          <span>
            <strong>{supabaseStatus === "connected" ? (supabaseUser ? "Supabase · aktif" : "Supabase · terhubung") : "Hubungkan Supabase"}</strong>
            <small>{supabaseUser ? supabaseUser.email : supabaseStatus === "connected" ? "Masuk akun untuk sync" : "Database, Auth & Storage"}</small>
          </span>
        </button>
        <NavLink to="/profil-saya" className="side-profile">
          <span className="avatar-mono">{profile.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>
          <span><strong>{profile.name}</strong><small>Lihat profil peneliti</small></span>
        </NavLink>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Lewati ke konten utama</a>
      <aside className="desktop-sidebar">{navContent}</aside>

      {mobileMenu && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileMenu(false)}>
          <aside className="mobile-drawer" onClick={(e) => e.stopPropagation()} aria-label="Menu navigasi seluler">
            <button type="button" className="icon-btn drawer-close" onClick={() => setMobileMenu(false)} aria-label="Tutup menu"><X size={20} /></button>
            {navContent}
          </aside>
        </div>
      )}

      <div className="app-main-col">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-menu-btn" onClick={() => setMobileMenu(true)} aria-label="Buka menu"><Menu size={21} /></button>
            <div className="breadcrumb">
              <span>RisetKu</span><ChevronRight size={13} /><strong>{pageTitle}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <button type="button" className="search-trigger" onClick={() => setSearchOpen(true)}>
              <Search size={15} /><span>Cari arsip…</span><kbd>⌘K</kbd>
            </button>
            <button type="button" className="btn btn-coral btn-compact topbar-new-btn" aria-label="Entri baru" onClick={() => openItemModal()}>
              <Plus size={16} /> <span>Entri baru</span>
            </button>
          </div>
        </header>

        <main id="main-content" className="main-content">{children}</main>

        <footer className="site-footer">
          <div>
            <strong>RisetKu</strong>
            <p>Pengetahuan bukan tumpukan. Ia konstelasi.</p>
          </div>
          <div className="footer-links">
            <NavLink to="/tentang-website">Tentang Website</NavLink>
            <NavLink to="/tentang-saya">Tentang Saya</NavLink>
            <NavLink to="/profil-saya">Profil Saya</NavLink>
            <NavLink to="/profil-website">Profil Website</NavLink>
            <NavLink to="/sosial"><GitBranch size={13} /> Jejaring</NavLink>
          </div>
        </footer>
      </div>

      <Suspense fallback={null}>
        {itemModal.open && <ItemFormModal />}
        {supabaseModalOpen && <SupabaseModal />}
        {searchOpen && <GlobalSearch />}
      </Suspense>
    </div>
  );
}
