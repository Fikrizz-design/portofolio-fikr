import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, Link } from "react-router";
import { Layout } from "@/components/Layout";
import Home from "@/pages/Home";

const ResearchCatalog = lazy(() => import("@/components/ResearchCatalog").then((m) => ({ default: m.ResearchCatalog })));
const SlidesPage = lazy(() => import("@/pages/SlidesPage"));
const CompetenciesPage = lazy(() => import("@/pages/CompetenciesPage"));
const SocialStructurePage = lazy(() => import("@/pages/SocialStructurePage"));
const AIAssistantPage = lazy(() => import("@/pages/AIAssistantPage"));
const AboutWebsitePage = lazy(() => import("@/pages/AboutWebsitePage"));
const AboutMePage = lazy(() => import("@/pages/AboutMePage"));
const MyProfilePage = lazy(() => import("@/pages/MyProfilePage"));
const WebsiteProfilePage = lazy(() => import("@/pages/WebsiteProfilePage"));

const PortfolioPage = lazy(() => import("@/pages/PortfolioPage"));

function NotFound() {
  return (
    <div className="empty-state">
      <h3>Halaman tidak ditemukan (404).</h3>
      <p>Alamat yang Anda buka tidak termasuk dalam ruang kerja RisetKu.</p>
      <Link to="/" className="btn btn-dark">Kembali ke Beranda</Link>
    </div>
  );
}

function PageFallback() {
  return <div className="empty-state compact"><p>Membuka ruang kerja…</p></div>;
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analisis" element={<ResearchCatalog kind="analisis" />} />
          <Route path="/jurnal" element={<ResearchCatalog kind="jurnal" />} />
          <Route path="/paper" element={<ResearchCatalog kind="paper" />} />
          <Route path="/slide" element={<SlidesPage />} />
          <Route path="/slides" element={<Navigate to="/slide" replace />} />
          <Route path="/portofolio" element={<PortfolioPage />} />
          <Route path="/kompetensi" element={<CompetenciesPage />} />
          <Route path="/sosial" element={<SocialStructurePage />} />
          <Route path="/asisten" element={<AIAssistantPage />} />
          <Route path="/tentang-website" element={<AboutWebsitePage />} />
          <Route path="/tentang-saya" element={<AboutMePage />} />
          <Route path="/profil-saya" element={<MyProfilePage />} />
          <Route path="/profil-website" element={<WebsiteProfilePage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
