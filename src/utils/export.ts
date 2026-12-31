import type { ResearchItem } from "@/types/research";

export function downloadText(content: string, filename: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function toBibTeX(items: ResearchItem[]): string {
  return items
    .map((item) => {
      const type = item.kind === "paper" ? "article" : item.kind === "jurnal" ? "article" : "techreport";
      const key = `${(item.authors[0] || "riset").split(" ").pop()?.toLowerCase() ?? "riset"}${item.year}${item.code.replace("-", "")}`;
      const lines = [
        `  title = {${item.title}},`,
        `  author = {${item.authors.join(" and ")}},`,
        `  year = {${item.year}},`,
        item.venue ? `  journal = {${item.venue}},` : "",
        item.doi ? `  doi = {${item.doi}},` : "",
        item.tags.length ? `  keywords = {${item.tags.join(", ")}},` : "",
        `  note = {Kode arsip RisetKu: ${item.code}}`,
      ].filter(Boolean);
      return `@${type}{${key},\n${lines.join("\n")}\n}`;
    })
    .join("\n\n");
}

export function toCSV(items: ResearchItem[]): string {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const headers = ["Kode", "Jenis", "Judul", "Penulis", "Tahun", "Terbitan", "Status", "Abstrak", "Metodologi", "Temuan", "Tags", "DOI"];
  const rows = items.map((i) =>
    [i.code, i.kind, i.title, i.authors.join("; "), i.year, i.venue, i.status, i.abstract, i.methodology, i.findings, i.tags.join("; "), i.doi || ""].map(esc).join(","),
  );
  return "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n");
}

export function kindLabel(kind: ResearchItem["kind"]) {
  return kind === "analisis" ? "Analisis" : kind === "jurnal" ? "Jurnal" : "Paper";
}
