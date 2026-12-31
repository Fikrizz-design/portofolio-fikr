import { LOMBA, PRESENTASI, SERTIFIKAT, TAUTAN, type Entry } from "@/data/portfolio";

function Section({ title, items }: { title: string; items: Entry[] }) {
  return (
    <section className="pf-section">
      <h2>{title}</h2>
      {items.length === 0 && <p className="pf-empty">Belum ada isi.</p>}
      {items.map((e) => (
        <article className="pf-card" key={e.title}>
          <strong>{e.title}</strong>
          {e.info && <p>{e.info}</p>}
          {e.file && <a href={e.file} target="_blank" rel="noopener noreferrer">Buka berkas</a>}
        </article>
      ))}
    </section>
  );
}

export default function PortfolioPage() {
  const links = TAUTAN.filter((l) => l.url);
  return (
    <div className="pf">
      <h1>Portofolio M Fikri Surya Firdaus</h1>
      <Section title="Sertifikat Kompetensi" items={SERTIFIKAT} />
      <Section title="Lomba" items={LOMBA} />
      <Section title="Presentasi" items={PRESENTASI} />
      <section className="pf-section">
        <h2>Sosial media & bisnis Fsolution</h2>
        {links.length === 0 && <p className="pf-empty">Tautan belum diisi.</p>}
        {links.map((l) => <a className="pf-card" key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
      </section>
    </div>
  );
}
