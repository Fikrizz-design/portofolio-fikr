// Edit file ini. Taruh berkas di folder public/ lalu tulis path-nya, mis. "/sertifikat/bnsp.pdf"
export type Entry = { title: string; info?: string; file?: string };
export const SERTIFIKAT: Entry[] = [];
export const LOMBA: Entry[] = [];
export const PRESENTASI: Entry[] = []; // mis. { title: "Proposal", file: "/presentasi/proposal.pptx" }
export const TAUTAN = [
  { label: "GitHub", url: "" },
  { label: "LinkedIn", url: "" },
  { label: "Instagram", url: "" },
  { label: "TikTok", url: "" },
  { label: "Fsolution (Firdaus Solution)", url: "" },
];
