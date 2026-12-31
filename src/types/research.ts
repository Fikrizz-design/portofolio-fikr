export type ItemKind = "analisis" | "jurnal" | "paper";

export interface ResearchItem {
  id: string;
  code: string;
  kind: ItemKind;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  status: string;
  abstract: string;
  methodology: string;
  findings: string;
  tags: string[];
  doi?: string;
  fileUrl?: string;
  filePath?: string;
  fileName?: string;
  isPublic: boolean;
  linkedCompetencies: string[];
  createdAt: string;
  updatedAt: string;
}

export type CompetencyDomain = "Metode" | "Data & Komputasi" | "Riset Lapangan" | "Komunikasi Ilmiah";

export interface Competency {
  id: string;
  code: string;
  name: string;
  domain: CompetencyDomain;
  level: number;
  years: number;
  summary: string;
  tools: string[];
  evidenceIds: string[];
  accent: string;
  updatedAt: string;
}

export type SocialLayer = "inti" | "institusi" | "komunitas" | "publik";

export interface SocialConnection {
  id: string;
  name: string;
  role: string;
  organization: string;
  layer: SocialLayer;
  supportTypes: string[];
  strength: number;
  notes: string;
  updatedAt: string;
}

export type SlideTheme = "ink" | "coral" | "paper" | "sage" | "mustard";
export type SlideLayout = "statement" | "bullets" | "chart" | "network" | "quote";

export interface Deck {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  duration: string;
  updatedAt: string;
}

export interface Slide {
  id: string;
  deckId: string;
  eyebrow: string;
  title: string;
  body: string;
  bullets: string[];
  theme: SlideTheme;
  layout: SlideLayout;
  metric?: string;
  metricLabel?: string;
  chartValues: number[];
  chartLabels: string[];
}

export interface ResearchProfile {
  name: string;
  pronouns: string;
  title: string;
  institution: string;
  location: string;
  bio: string;
  story: string;
  email: string;
  website: string;
  orcid: string;
  linkedin: string;
  github: string;
  researchInterests: string[];
  education: { degree: string; school: string; year: string }[];
  updatedAt: string;
}

export interface ActivityEntry {
  id: string;
  message: string;
  timestamp: string;
}
