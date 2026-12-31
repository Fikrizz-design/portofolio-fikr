import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { Competency, Deck, ResearchItem, ResearchProfile, Slide, SocialConnection } from "@/types/research";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface CloudBundle {
  items: ResearchItem[];
  competencies: Competency[];
  social: SocialConnection[];
  decks: Deck[];
  slides: Slide[];
  profile?: ResearchProfile;
}

const CONFIG_KEY = "risetku.supabase.config.v1";
let cachedClient: SupabaseClient | null = null;
let cachedSignature = "";

export function loadSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url && parsed.anonKey) return { url: parsed.url, anonKey: parsed.anonKey };
    }
  } catch {
    // ignore malformed local settings
  }
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return envUrl && envKey ? { url: envUrl, anonKey: envKey } : { url: "", anonKey: "" };
}

export function saveSupabaseConfig(config: SupabaseConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  cachedClient = null;
  cachedSignature = "";
}

export function clearSupabaseConfig() {
  localStorage.removeItem(CONFIG_KEY);
  cachedClient = null;
  cachedSignature = "";
}

export function getSupabaseClient(config: SupabaseConfig): SupabaseClient {
  const normalized = { url: config.url.trim().replace(/\/+$/, ""), anonKey: config.anonKey.trim() };
  const signature = `${normalized.url}|${normalized.anonKey}`;
  if (cachedClient && cachedSignature === signature) return cachedClient;
  cachedClient = createClient(normalized.url, normalized.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  cachedSignature = signature;
  return cachedClient;
}

function friendlyDbError(error: { message?: string; code?: string }, fallback: string): string {
  const msg = error.message ?? fallback;
  if (error.code === "PGRST205" || error.code === "42P01" || msg.includes("Could not find the table") || msg.includes("relation")) {
    return "Tabel RisetKu belum ada di proyek Supabase ini. Buka tab SQL & Penyimpanan, lalu jalankan skema SQL terlebih dahulu.";
  }
  if (msg.includes("row-level security") || error.code === "42501") {
    return "Ditolak oleh Row-Level Security (RLS). Masuk dengan akun Supabase dan pastikan Anda pemilik data ini.";
  }
  if (msg.includes("Invalid login credentials")) return "Email atau kata sandi Supabase salah.";
  if (msg.includes("Failed to fetch") || error.code === "TIMEOUT") return msg.startsWith("Waktu koneksi") ? msg : "Tidak dapat menghubungi URL Supabase. Periksa kembali Project URL dan koneksi jaringan.";
  return `${fallback}: ${msg}`;
}

export async function inspectSupabase(client: SupabaseClient): Promise<{ ok: true } | { ok: false; message: string }> {
  const timeout = new Promise<{ data: null; error: { message: string; code?: string } }>((resolve) => {
    setTimeout(() => resolve({ data: null, error: { message: "Waktu koneksi ke Supabase habis (12 detik). Periksa Project URL, koneksi internet, atau apakah proyek sedang dalam status pause.", code: "TIMEOUT" } }), 12000);
  });
  const { error } = await Promise.race([
    client.from("research_items").select("id", { count: "exact", head: true }),
    timeout,
  ]);
  if (error) return { ok: false, message: friendlyDbError(error, "Koneksi gagal") };
  return { ok: true };
}

export async function getCurrentUser(client: SupabaseClient): Promise<User | null> {
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export async function signInSupabase(client: SupabaseClient, email: string, password: string): Promise<{ user?: User; error?: string }> {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { error: friendlyDbError(error, "Gagal masuk") };
  return { user: data.user };
}

export async function signUpSupabase(client: SupabaseClient, email: string, password: string): Promise<{ user?: User; error?: string; needsConfirmation?: boolean }> {
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) return { error: friendlyDbError(error, "Gagal mendaftar") };
  return { user: data.user ?? undefined, needsConfirmation: !data.session };
}

function itemToRow(item: ResearchItem, userId: string) {
  return {
    user_id: userId,
    external_id: item.id,
    code: item.code,
    kind: item.kind,
    title: item.title,
    authors: item.authors,
    year: item.year,
    venue: item.venue,
    status: item.status,
    abstract: item.abstract,
    methodology: item.methodology,
    findings: item.findings,
    tags: item.tags,
    doi: item.doi || null,
    file_url: item.fileUrl || null,
    file_path: item.filePath || null,
    file_name: item.fileName || null,
    is_public: item.isPublic,
    linked_competencies: item.linkedCompetencies,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToItem(row: any): ResearchItem {
  return {
    id: row.external_id || String(row.id),
    code: row.code,
    kind: row.kind,
    title: row.title,
    authors: row.authors ?? [],
    year: row.year,
    venue: row.venue ?? "",
    status: row.status ?? "Draf",
    abstract: row.abstract ?? "",
    methodology: row.methodology ?? "",
    findings: row.findings ?? "",
    tags: row.tags ?? [],
    doi: row.doi ?? undefined,
    fileUrl: row.file_url ?? undefined,
    filePath: row.file_path ?? undefined,
    fileName: row.file_name ?? undefined,
    isPublic: Boolean(row.is_public),
    linkedCompetencies: row.linked_competencies ?? [],
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function pushBundleToSupabase(
  client: SupabaseClient,
  userId: string,
  bundle: CloudBundle,
): Promise<{ counts: Record<string, number> }> {
  const upsertPayload = async (table: string, rows: Record<string, unknown>[], conflict: string, label: string) => {
    if (!rows.length) return;
    const { error } = await client.from(table).upsert(rows, { onConflict: conflict });
    if (error) throw new Error(`${label}: ${friendlyDbError(error, "Sinkronisasi gagal")}`);
  };

  await upsertPayload("research_items", bundle.items.map((i) => itemToRow(i, userId)), "user_id,external_id", "Analisis/Jurnal/Paper");
  await upsertPayload(
    "competencies",
    bundle.competencies.map((c) => ({ user_id: userId, external_id: c.id, payload: c, updated_at: c.updatedAt })),
    "user_id,external_id",
    "Kompetensi",
  );
  await upsertPayload(
    "social_connections",
    bundle.social.map((s) => ({ user_id: userId, external_id: s.id, payload: s, updated_at: s.updatedAt })),
    "user_id,external_id",
    "Jejaring sosial",
  );
  await upsertPayload(
    "decks",
    bundle.decks.map((d) => ({ user_id: userId, external_id: d.id, payload: d, updated_at: d.updatedAt })),
    "user_id,external_id",
    "Deck slide",
  );
  await upsertPayload(
    "slides",
    bundle.slides.map((s, idx) => ({ user_id: userId, external_id: s.id, deck_external_id: s.deckId, sort_order: idx, payload: s, updated_at: new Date().toISOString() })),
    "user_id,external_id",
    "Slide",
  );
  await upsertPayload(
    "research_profiles",
    [{ user_id: userId, payload: bundle.profile, updated_at: new Date().toISOString() }],
    "user_id",
    "Profil",
  );

  return {
    counts: {
      arsip: bundle.items.length,
      kompetensi: bundle.competencies.length,
      sosial: bundle.social.length,
      slide: bundle.slides.length,
    },
  };
}

export async function pullBundleFromSupabase(client: SupabaseClient, userId: string): Promise<CloudBundle> {
  const [itemsRes, compRes, socialRes, decksRes, slidesRes, profileRes] = await Promise.all([
    client.from("research_items").select("*").eq("user_id", userId).order("updated_at", { ascending: false }),
    client.from("competencies").select("payload").eq("user_id", userId),
    client.from("social_connections").select("payload").eq("user_id", userId),
    client.from("decks").select("payload").eq("user_id", userId),
    client.from("slides").select("payload, deck_external_id").eq("user_id", userId).order("sort_order", { ascending: true }),
    client.from("research_profiles").select("payload").eq("user_id", userId).maybeSingle(),
  ]);

  for (const res of [itemsRes, compRes, socialRes, decksRes, slidesRes]) {
    if (res.error) throw new Error(friendlyDbError(res.error, "Gagal membaca data cloud"));
  }

  const items = (itemsRes.data ?? []).map(rowToItem);
  const competencies = (compRes.data ?? []).map((r) => r.payload as Competency);
  const social = (socialRes.data ?? []).map((r) => r.payload as SocialConnection);
  const decks = (decksRes.data ?? []).map((r) => r.payload as Deck);
  const slides = (slidesRes.data ?? []).map((r) => ({ ...(r.payload as Slide), deckId: (r.payload as Slide).deckId || r.deck_external_id }));

  return {
    items,
    competencies,
    social,
    decks,
    slides,
    profile: (profileRes.data?.payload as ResearchProfile | undefined) ?? undefined,
  };
}

export async function upsertRemoteItem(client: SupabaseClient, userId: string, item: ResearchItem) {
  const { error } = await client.from("research_items").upsert(itemToRow(item, userId), { onConflict: "user_id,external_id" });
  if (error) throw new Error(friendlyDbError(error, "Gagal menyimpan ke Supabase"));
}

export async function deleteRemoteItem(client: SupabaseClient, userId: string, externalId: string) {
  const { error } = await client.from("research_items").delete().eq("user_id", userId).eq("external_id", externalId);
  if (error) throw new Error(friendlyDbError(error, "Gagal menghapus di Supabase"));
}

export async function upsertPayloadRow(client: SupabaseClient, table: string, userId: string, externalId: string, payload: unknown, extra: Record<string, unknown> = {}) {
  const { error } = await client
    .from(table)
    .upsert({ user_id: userId, external_id: externalId, payload, ...extra }, { onConflict: "user_id,external_id" });
  if (error) throw new Error(friendlyDbError(error, `Gagal menyimpan ${table}`));
}

export async function deletePayloadRow(client: SupabaseClient, table: string, userId: string, externalId: string) {
  const { error } = await client.from(table).delete().eq("user_id", userId).eq("external_id", externalId);
  if (error) throw new Error(friendlyDbError(error, `Gagal menghapus ${table}`));
}

export async function upsertRemoteProfile(client: SupabaseClient, userId: string, profile: ResearchProfile) {
  const { error } = await client.from("research_profiles").upsert({ user_id: userId, payload: profile }, { onConflict: "user_id" });
  if (error) throw new Error(friendlyDbError(error, "Gagal menyimpan profil"));
}

export async function uploadResearchFile(client: SupabaseClient, userId: string, file: File): Promise<{ filePath: string; fileUrl: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await client.storage.from("research-files").upload(path, file, { upsert: false, contentType: file.type || "application/pdf" });
  if (error) throw new Error(`Unggah PDF gagal: ${error.message}`);
  const { data, error: signErr } = await client.storage.from("research-files").createSignedUrl(path, 60 * 60);
  if (signErr) return { filePath: path, fileUrl: "" };
  return { filePath: path, fileUrl: data.signedUrl };
}

export async function openResearchFile(client: SupabaseClient, item: ResearchItem) {
  if (item.filePath) {
    const { data, error } = await client.storage.from("research-files").createSignedUrl(item.filePath, 600);
    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      return;
    }
  }
  if (item.fileUrl) window.open(item.fileUrl, "_blank", "noopener,noreferrer");
}
