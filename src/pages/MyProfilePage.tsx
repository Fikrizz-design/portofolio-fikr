import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, Copy, Download, Globe, Mail, MapPin, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { useResearch } from "@/context/ResearchContext";
import type { ResearchProfile } from "@/types/research";
import { downloadText } from "@/utils/export";

export default function MyProfilePage() {
  const { profile, competencies, items, saveProfile } = useResearch();
  const [editOpen, setEditOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState(profile.name);
  const [pronouns, setPronouns] = useState(profile.pronouns);
  const [title, setTitle] = useState(profile.title);
  const [institution, setInstitution] = useState(profile.institution);
  const [location, setLocation] = useState(profile.location);
  const [bio, setBio] = useState(profile.bio);
  const [story, setStory] = useState(profile.story);
  const [email, setEmail] = useState(profile.email);
  const [website, setWebsite] = useState(profile.website);
  const [orcid, setOrcid] = useState(profile.orcid);
  const [linkedin, setLinkedin] = useState(profile.linkedin);
  const [github, setGithub] = useState(profile.github);
  const [interests, setInterests] = useState(profile.researchInterests.join(", "));
  const [eduText, setEduText] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!editOpen) return;
    setName(profile.name); setPronouns(profile.pronouns); setTitle(profile.title); setInstitution(profile.institution);
    setLocation(profile.location); setBio(profile.bio); setStory(profile.story); setEmail(profile.email);
    setWebsite(profile.website); setOrcid(profile.orcid); setLinkedin(profile.linkedin); setGithub(profile.github);
    setInterests(profile.researchInterests.join(", "));
    setEduText(profile.education.map((e) => `${e.degree} | ${e.school} | ${e.year}`).join("\n"));
    setErr("");
  }, [editOpen, profile]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || title.trim().length < 3) { setErr("Nama dan gelar/peran profesional wajib diisi."); return; }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) { setErr("Alamat email tidak valid."); return; }
    const education = eduText.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const [degree, school, year] = line.split("|").map((s) => s.trim());
      return { degree: degree || "Pendidikan", school: school || "Institusi", year: year || "—" };
    });
    const next: ResearchProfile = {
      ...profile, name: name.trim(), pronouns: pronouns.trim(), title: title.trim(), institution: institution.trim(), location: location.trim(),
      bio: bio.trim(), story: story.trim(), email: email.trim(), website: website.trim(), orcid: orcid.trim(), linkedin: linkedin.trim(), github: github.trim(),
      researchInterests: interests.split(",").map((s) => s.trim()).filter(Boolean), education,
    };
    await saveProfile(next);
    setEditOpen(false);
    toast.success("Profil peneliti diperbarui");
  };

  const downloadCv = () => {
    const papers = items.filter((i) => i.kind === "paper");
    const lines = [
      `# ${profile.name}`, `${profile.title} — ${profile.institution}`, `${profile.location} · ${profile.email}`, "", "## Ringkasan", profile.bio, "",
      "## Pendidikan", ...profile.education.map((e) => `- ${e.year} · ${e.degree}, ${e.school}`), "",
      "## Kompetensi Utama", ...competencies.map((c) => `- ${c.name} (level ${c.level}/100, ${c.years} tahun)`), "",
      "## Paper & Publikasi Terpilih", ...papers.map((p) => `- ${p.authors.join(", ")} (${p.year}). ${p.title}. _${p.venue}_.${p.doi ? ` https://doi.org/${p.doi}` : ""}`), "",
      "## Minat Riset", profile.researchInterests.join(" · "),
    ];
    downloadText(lines.join("\n"), `CV-${profile.name.toLowerCase().replace(/\s+/g, "-")}.md`);
    toast.success("CV diunduh dalam format Markdown");
  };

  const links = [
    { label: "ORCID", url: profile.orcid },
    { label: "LinkedIn", url: profile.linkedin },
    { label: "GitHub", url: profile.github },
    { label: "Situs pribadi", url: profile.website },
  ].filter((l) => l.url && /^https?:\/\//.test(l.url));

  return (
    <div className="profile-me-page">
      <div className="profile-layout">
        <aside className="profile-dossier-side">
          <div className="dossier-sticky">
            <div className="dossier-badge">
              <span className="dossier-monogram">{profile.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <span className="mono">PROFIL PENELITI</span>
            </div>
            <h1>{profile.name}</h1>
            <p className="dossier-role">{profile.title}</p>
            <p className="dossier-inst">{profile.institution}</p>
            <div className="dossier-facts">
              <span><MapPin size={14} /> {profile.location}</span>
              {profile.email && <a href={`mailto:${profile.email}`}><Mail size={14} /> {profile.email}</a>}
              {profile.pronouns && <span className="mono">Pronomina: {profile.pronouns}</span>}
            </div>
            <div className="dossier-actions">
              <button type="button" className="btn btn-coral" onClick={() => setEditOpen(true)}><Pencil size={15} /> Sunting profil</button>
              <button type="button" className="btn btn-outline" onClick={downloadCv}><Download size={15} /> Unduh CV (.md)</button>
              <button type="button" className="btn btn-ghost" onClick={async () => { await navigator.clipboard.writeText(`${profile.name}. (${new Date().getFullYear()}). Profil peneliti: ${profile.title}, ${profile.institution}.`); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Tersalin" : "Salin kutipan identitas"}</button>
            </div>
            {links.length > 0 && (
              <div className="dossier-links">
                {links.map((l) => <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer"><Globe size={13} /> {l.label}</a>)}
              </div>
            )}
            <p className="form-hint dossier-note">Profil awal berupa contoh yang dapat langsung Anda ganti. Jika akun Supabase aktif, profil turut disinkronkan ke cloud.</p>
          </div>
        </aside>

        <div className="profile-dossier-main">
          <section className="dossier-section">
            <span className="eyebrow">RINGKASAN AKADEMIK</span>
            <p className="dossier-bio">{profile.bio}</p>
            <div className="tags-wrap">{profile.researchInterests.map((t) => <span className="tag tag-coral" key={t}>{t}</span>)}</div>
          </section>

          <section className="dossier-section">
            <span className="eyebrow">PENDIDIKAN</span>
            <div className="edu-table">
              {profile.education.map((e, i) => (
                <div key={i} className="edu-row"><span className="mono">{e.year}</span><div><strong>{e.degree}</strong><p>{e.school}</p></div></div>
              ))}
            </div>
          </section>

          <section className="dossier-section">
            <div className="section-head-editorial compact-head"><div><span className="eyebrow">KOMPETENSI INTI</span><h2>Area keahlian terverifikasi</h2></div><Link to="/kompetensi" className="text-arrow-link">Semua kompetensi →</Link></div>
            <div className="profile-comp-list">
              {competencies.slice(0, 4).map((c) => (
                <Link to={`/kompetensi?focus=${c.id}`} key={c.id} className="profile-comp-row">
                  <i style={{ background: c.accent }} />
                  <div><strong>{c.name}</strong><small>{c.tools.slice(0, 4).join(" · ")}</small></div>
                  <span className="mono">{c.level}/100</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="dossier-section">
            <div className="section-head-editorial compact-head"><div><span className="eyebrow">PUBLIKASI & NASKAH</span><h2>Karya tertulis terpilih</h2></div><Link to="/paper" className="text-arrow-link">Buka semua paper →</Link></div>
            <div className="pub-list">
              {items.filter((i) => i.kind === "paper").map((p) => (
                <Link key={p.id} to={`/paper?open=${p.id}`} className="pub-item">
                  <span className="mono">{p.year}</span>
                  <div><strong>{p.title}</strong><p>{p.authors.join(", ")}</p><small>{p.venue}</small></div>
                  <span className="status-pill">{p.status}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <Modal open={editOpen} onOpenChange={setEditOpen} title="Sunting Profil Saya" description="Perbarui identitas, afiliasi, riwayat pendidikan, dan tautan akademik." size="lg">
        <form onSubmit={save} className="form-stack" noValidate>
          <div className="form-grid-2">
            <label className="field"><span>Nama lengkap *</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="field"><span>Pronomina</span><input value={pronouns} onChange={(e) => setPronouns(e.target.value)} /></label>
          </div>
          <label className="field"><span>Peran / gelar profesional *</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="form-grid-2">
            <label className="field"><span>Institusi</span><input value={institution} onChange={(e) => setInstitution(e.target.value)} /></label>
            <label className="field"><span>Lokasi</span><input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
          </div>
          <label className="field"><span>Bio singkat</span><textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} /></label>
          <label className="field"><span>Cerita / pernyataan riset (untuk halaman Tentang Saya)</span><textarea rows={4} value={story} onChange={(e) => setStory(e.target.value)} /></label>
          <div className="form-grid-2">
            <label className="field"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="field"><span>Minat riset (koma)</span><input value={interests} onChange={(e) => setInterests(e.target.value)} /></label>
          </div>
          <div className="form-grid-2">
            <label className="field"><span>URL ORCID (https://orcid.org/…)</span><input value={orcid} onChange={(e) => setOrcid(e.target.value)} placeholder="https://orcid.org/…" /></label>
            <label className="field"><span>URL situs pribadi</span><input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" /></label>
            <label className="field"><span>URL LinkedIn</span><input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/…" /></label>
            <label className="field"><span>URL GitHub</span><input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/…" /></label>
          </div>
          <label className="field"><span>Pendidikan — format: Gelar | Universitas | Tahun (satu baris satu pendidikan)</span><textarea rows={3} value={eduText} onChange={(e) => setEduText(e.target.value)} /></label>
          {err && <p className="field-error">{err}</p>}
          <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={() => setEditOpen(false)}>Batal</button><button type="submit" className="btn btn-dark">Simpan profil</button></div>
        </form>
      </Modal>
    </div>
  );
}
