import { generateObject, generateText } from "ai";
import { createRouter, publicQuery } from "./middleware";
import { aiAskInputSchema, aiSummarySchema, type AiFailureKind } from "../contracts/research";
import { z } from "zod";
import {
  AiInvalidRequest,
  AiMisconfigured,
  AiTransient,
  AiUnavailable,
  ContentRejected,
  classifyAiError,
  listModels,
} from "./ai/ai-client";
import { kimiGw } from "./ai/provider";

function toFailure(err: unknown): { ok: false; kind: AiFailureKind; message: string } {
  const mapped = classifyAiError(err);
  if (mapped instanceof AiUnavailable || (mapped instanceof ContentRejected && /权益|entitlement|额度/.test(mapped.message))) {
    return {
      ok: false,
      kind: "quota",
      message: "Kuota model AI pemilik situs sedang habis atau belum tersedia. Fitur AI akan memakai penelusuran arsip lokal sementara.",
    };
  }
  if (mapped instanceof AiMisconfigured) {
    return {
      ok: false,
      kind: "misconfigured",
      message: "Layanan model AI belum terkonfigurasi. Buka ulang atau publikasikan situs sekali agar kredensial platform tersedia.",
    };
  }
  if (mapped instanceof AiTransient) {
    return { ok: false, kind: "transient", message: "Server model sedang sibuk atau koneksi terputus. Coba kirim ulang beberapa saat lagi." };
  }
  if (mapped instanceof ContentRejected) {
    return { ok: false, kind: "rejected", message: "Pertanyaan atau dokumen ditolak oleh filter keamanan. Coba parafrasekan pertanyaan Anda." };
  }
  if (mapped instanceof AiInvalidRequest) {
    return { ok: false, kind: "invalid", message: "Permintaan tidak dapat diproses model. Kurangi panjang konteks lalu coba lagi." };
  }
  return { ok: false, kind: "transient", message: "Terjadi kendala tak terduga saat menghubungi model AI." };
}

function formatContext(context: Array<z.infer<typeof import("../contracts/research").aiContextItemSchema>>) {
  if (!context.length) return "Arsip terpilih kosong. Jawab secara umum dan jelaskan bahwa jawaban tidak merujuk dokumen pengguna.";
  return context
    .map(
      (c) =>
        `[${c.code}] (${c.kind.toUpperCase()}) ${c.title} — ${c.year ?? ""}\n` +
        `Ringkasan: ${c.summary}\nMetode: ${c.methodology ?? "-"}\nLabel: ${c.tags.join(", ")}`,
    )
    .join("\n\n---\n\n");
}

const SYSTEM_PROMPT = `Kamu adalah asisten riset pribadi di dalam RisetKu. Jawab dalam bahasa Indonesia yang jernih, analitis, dan tidak berbasa-basi.
Aturan wajib:
1. Gunakan konteks arsip yang diberikan sebagai sumber utama. Setiap klaim yang berasal dari arsip harus menyertakan sitasi kode persis seperti [AN-01] atau [PP-03].
2. Jika jawaban memerlukan informasi di luar arsip atau pengetahuan umum, tandai dengan frasa "Di luar arsip:" dan jangan mengarang DOI, penulis, angka, atau sitasi.
3. Jika konteks tidak cukup untuk menjawab, katakan terus terang apa yang belum diketahui dan sarankan dokumen atau analisis lanjutan.
4. Susun jawaban dengan paragraf pendek dan butir yang relevan. Akhiri dengan satu pertanyaan reflektif singkat yang membantu riset pengguna.`;

export const aiRouter = createRouter({
  status: publicQuery.query(async () => {
    try {
      const { defaultModelId, models } = await listModels();
      return { available: true as const, defaultModelId, modelCount: models.length };
    } catch (err) {
      const failure = toFailure(err);
      return { available: false as const, defaultModelId: "", modelCount: 0, message: failure.message };
    }
  }),

  ask: publicQuery.input(aiAskInputSchema).mutation(async ({ input }) => {
    try {
      const { defaultModelId } = await listModels();
      const historyText = input.history
        .map((h) => `${h.role === "user" ? "Pengguna" : "Asisten"}: ${h.content}`)
        .join("\n\n");
      const prompt = [
        `KONTEKS ARSIP (${input.context.length} dokumen):\n${formatContext(input.context)}`,
        historyText ? `RIWAYAT PERCAKAPAN:\n${historyText}` : "",
        `PERTANYAAN PENGGUNA:\n${input.question}`,
      ]
        .filter(Boolean)
        .join("\n\n================\n\n");

      const result = await generateText({
        model: kimiGw(defaultModelId),
        system: SYSTEM_PROMPT,
        prompt,
        providerOptions: { "kimi-gw": { max_completion_tokens: 2200 } },
      });
      const citedCodes = Array.from(new Set(Array.from(result.text.matchAll(/\[([A-Z]{2,3}-[A-Z0-9]+)\]/g)).map((m) => m[1])));
      return { ok: true as const, text: result.text, model: defaultModelId, citedCodes };
    } catch (err) {
      return toFailure(err);
    }
  }),

  summarize: publicQuery
    .input(
      z.object({
        code: z.string(),
        title: z.string(),
        abstract: z.string(),
        methodology: z.string(),
        findings: z.string(),
        tags: z.array(z.string()),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        const { defaultModelId } = await listModels();
        const { object } = await generateObject({
          model: kimiGw(defaultModelId),
          schema: aiSummarySchema,
          system: "Kamu adalah editor riset yang teliti. Gunakan bahasa Indonesia akademik yang ringkas, kritis, dan spesifik. Jangan menambah data yang tidak ada di teks.",
          prompt: `Analisis catatan riset berikut (${input.code}) — ${input.title}\n\nAbstrak:\n${input.abstract}\n\nMetode:\n${input.methodology}\n\nTemuan/catatan:\n${input.findings}\n\nLabel: ${input.tags.join(", ")}`,
        });
        return { ok: true as const, data: object, model: defaultModelId };
      } catch (err) {
        return toFailure(err);
      }
    }),
});
