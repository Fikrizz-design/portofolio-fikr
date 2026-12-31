import { z } from "zod";

export const aiContextItemSchema = z.object({
  code: z.string(),
  kind: z.enum(["analisis", "jurnal", "paper", "kompetensi"]),
  title: z.string(),
  year: z.union([z.string(), z.number()]).optional(),
  summary: z.string(),
  methodology: z.string().optional(),
  tags: z.array(z.string()).max(12).default([]),
});

export const aiAskInputSchema = z.object({
  question: z.string().min(3).max(4000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(6000) }))
    .max(10)
    .default([]),
  context: z.array(aiContextItemSchema).max(32).default([]),
});

export type AiContextItem = z.infer<typeof aiContextItemSchema>;
export type AiAskInput = z.infer<typeof aiAskInputSchema>;

export type AiFailureKind = "quota" | "misconfigured" | "transient" | "rejected" | "invalid";

export type AiAskResult =
  | { ok: true; text: string; model: string; citedCodes: string[] }
  | { ok: false; kind: AiFailureKind; message: string };

export const aiSummarySchema = z.object({
  ringkasan: z.string(),
  temuanUtama: z.array(z.string()).max(4),
  catatanMetode: z.string(),
  batasan: z.string(),
  pertanyaanLanjutan: z.array(z.string()).max(3),
});

export type AiSummaryData = z.infer<typeof aiSummarySchema>;
export type AiSummaryResult =
  | { ok: true; data: AiSummaryData; model: string }
  | { ok: false; kind: AiFailureKind; message: string };
