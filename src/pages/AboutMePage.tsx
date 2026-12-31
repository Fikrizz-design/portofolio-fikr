import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { useResearch } from "@/context/ResearchContext";

const OPEN_QUESTIONS = [
  "Masalah apa di sekitar saya yang paling perlu diteliti lebih dulu?",
  "Bagaimana AI bisa membantu menyelesaikannya?",
];

export default function AboutMePage() {
  const { profile, items, competencies } = useResearch();

  return (
    <div className="about-me-page">
      <section className="me-manifesto">
        <div className="me-manifesto-text">
          <span className="eyebrow">TENTANG SAYA · CATATAN PENELITI</span>
          <h1>Saya percaya metode yang baik membuat dunia lebih bisa didengar, bukan sekadar lebih mudah dihitung.</h1>
          <p className="me-byline">{profile.name} — {profile.title} · {profile.location}</p>
        </div>
        <div className="me-portrait-card" aria-label={`Kartu identitas riset ${profile.name}`}>
          <svg viewBox="0 0 240 240" className="me-portrait-svg" aria-hidden="true">
            <circle cx="120" cy="120" r="110" fill="#7fd8cc" stroke="#0f2233" strokeWidth="2" />
            <circle cx="120" cy="120" r="82" fill="#0f2233" />
            <circle cx="92" cy="106" r="20" fill="#eef4f8" />
            <circle cx="152" cy="92" r="16" fill="#f2b84b" />
            <circle cx="156" cy="152" r="14" fill="#9cc4a8" />
            <circle cx="84" cy="158" r="12" fill="#5d80d9" />
            <path d="M108 100L138 95M106 120L146 145M92 126L86 145M152 109L155 136M102 158L142 153" stroke="#eef4f8" strokeWidth="2.5" />
          </svg>
          <p className="mono">{profile.location.toUpperCase()}</p>
        </div>
      </section>

      <section className="editorial-essay me-story-section">
        <div className="essay-aside">
          <span className="eyebrow">CERITA & POSISI</span>
          <h2>Belajar, meneliti, berinovasi.</h2>
          <div className="interest-pills tags-wrap">{profile.researchInterests.map((t) => <span className="tag tag-mustard" key={t}>{t}</span>)}</div>
        </div>
        <div className="essay-body">
          {profile.story.split("\n").filter(Boolean).map((p, i) => <p key={i} className={i === 0 ? "dropcap" : ""}>{p}</p>)}
          <p>{profile.bio}</p>
        </div>
      </section>

      <section className="principles-section">
        <div className="section-head-editorial"><div><span className="eyebrow">CARA SAYA BEKERJA</span><h2>Tiga pegangan dalam berkarya</h2></div></div>
        <div className="principles-cascade">
          <article className="principle-item p-one">
            <span className="mono">PRINSIP A</span>
            <h3>Bukti perlu alamat asal.</h3>
            <p>Setiap angka dan kutipan harus bisa ditelusuri ke dokumen sumber, versi dataset, dan keputusan pembersihan data yang membentuknya.</p>
          </article>
          <article className="principle-item p-two">
            <span className="mono">PRINSIP B</span>
            <h3>Keraguan adalah data.</h3>
            <p>Catatan kegagalan model dan ketidakcocokan hasil di lapangan bukan aib—keduanya sering menjadi pintu menuju pertanyaan yang lebih tepat.</p>
          </article>
          <article className="principle-item p-three">
            <span className="mono">PRINSIP C</span>
            <h3>Bukti harus bisa dibicarakan bersama.</h3>
            <p>Jika temuan tidak dapat dijelaskan kembali oleh orang yang hidupnya terkena dampak kebijakan, proses riset belum selesai.</p>
          </article>
        </div>
      </section>

      <section className="journey-section">
        <div className="journey-timeline">
          <span className="eyebrow">LINTASAN AKADEMIK</span>
          <h2>Perjalanan pendidikan & praktik</h2>
          <div className="timeline-list">
            {profile.education.map((e, i) => (
              <div className="timeline-row" key={`${e.year}-${i}`}><span className="mono">{e.year}</span><div><strong>{e.degree}</strong><p>{e.school}</p></div></div>
            ))}
          </div>
        </div>

        <div className="open-questions-box">
          <span className="eyebrow">PERTANYAAN YANG MASIH TERBUKA</span>
          <h2>Yang sedang saya pikirkan</h2>
          <div className="open-q-list">
            {OPEN_QUESTIONS.map((q, i) => (
              <div className="open-q-item" key={i}>
                <p>{q}</p>
                <Link to={`/asisten?q=${encodeURIComponent(q)}`}><Sparkles size={14} /> Diskusikan dengan AI</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="me-next-links">
        <Link to="/profil-saya">Lihat CV & Profil lengkap <ArrowRight size={17} /></Link>
        <Link to="/sosial">Kenali jejaring dukungan saya <ArrowUpRight size={17} /></Link>
      </div>
    </div>
  );
}
