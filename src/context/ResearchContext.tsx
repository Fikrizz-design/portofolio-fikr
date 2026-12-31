import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { SEED_COMPETENCIES, SEED_DECKS, SEED_ITEMS, SEED_PROFILE, SEED_SLIDES, SEED_SOCIAL } from "@/data/seed";
import type {
  ActivityEntry,
  Competency,
  Deck,
  ItemKind,
  ResearchItem,
  ResearchProfile,
  Slide,
  SocialConnection,
} from "@/types/research";
import {
  clearSupabaseConfig,
  deletePayloadRow,
  deleteRemoteItem,
  getCurrentUser,
  getSupabaseClient,
  inspectSupabase,
  loadSupabaseConfig,
  openResearchFile,
  pullBundleFromSupabase,
  pushBundleToSupabase,
  saveSupabaseConfig,
  signInSupabase,
  signUpSupabase,
  upsertPayloadRow,
  upsertRemoteItem,
  upsertRemoteProfile,
  uploadResearchFile,
  type CloudBundle,
  type SupabaseConfig,
} from "@/services/supabaseService";

export type ItemDraft = Omit<ResearchItem, "id" | "code" | "createdAt" | "updatedAt">;
export type CompetencyDraft = Omit<Competency, "id" | "code" | "updatedAt">;
export type SocialDraft = Omit<SocialConnection, "id" | "updatedAt">;
export type SlideDraft = Omit<Slide, "id">;
export type DeckDraft = Omit<Deck, "id" | "updatedAt">;

interface ItemModalState {
  open: boolean;
  kind?: ItemKind;
  item?: ResearchItem;
}

interface ResearchContextValue {
  items: ResearchItem[];
  competencies: Competency[];
  social: SocialConnection[];
  decks: Deck[];
  slides: Slide[];
  profile: ResearchProfile;
  activity: ActivityEntry[];
  itemModal: ItemModalState;
  openItemModal: (kind?: ItemKind, item?: ResearchItem) => void;
  closeItemModal: () => void;
  supabaseModalOpen: boolean;
  setSupabaseModalOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  saveItem: (draft: ItemDraft, file?: File, editingId?: string) => Promise<ResearchItem>;
  deleteItem: (id: string) => Promise<void>;
  duplicateItem: (item: ResearchItem) => Promise<ResearchItem>;
  importItems: (incoming: ResearchItem[]) => Promise<number>;

  saveCompetency: (draft: CompetencyDraft, editingId?: string) => Promise<Competency>;
  deleteCompetency: (id: string) => Promise<void>;

  saveSocial: (draft: SocialDraft, editingId?: string) => Promise<SocialConnection>;
  deleteSocial: (id: string) => Promise<void>;

  saveSlide: (draft: SlideDraft, editingId?: string) => Promise<Slide>;
  duplicateSlide: (slide: Slide) => Promise<Slide>;
  deleteSlide: (id: string) => Promise<void>;
  moveSlide: (id: string, direction: -1 | 1) => void;
  saveDeck: (draft: DeckDraft) => Promise<Deck>;
  deleteDeck: (deckId: string) => Promise<void>;

  saveProfile: (profile: ResearchProfile) => Promise<void>;
  exportAll: () => void;
  importAll: (raw: unknown) => Promise<void>;
  resetDemo: () => void;

  supabaseConfig: SupabaseConfig;
  supabaseStatus: "disconnected" | "connecting" | "connected" | "error";
  supabaseMessage: string;
  supabaseUser: User | null;
  lastSyncedAt: string | null;
  connectSupabase: (config: SupabaseConfig) => Promise<boolean>;
  disconnectSupabase: () => void;
  loginSupabase: (email: string, password: string, mode: "login" | "register") => Promise<boolean>;
  logoutSupabase: () => Promise<void>;
  pushToSupabase: () => Promise<boolean>;
  pullFromSupabase: () => Promise<boolean>;
  openItemFile: (item: ResearchItem) => Promise<void>;
}

const ResearchContext = createContext<ResearchContextValue | null>(null);
const PREFIX = "risetku.data.v2.";

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function makeCode(kind: ItemKind, items: ResearchItem[]) {
  const prefix = kind === "analisis" ? "AN" : kind === "jurnal" ? "JR" : "PP";
  const max = items
    .filter((i) => i.code.startsWith(`${prefix}-`))
    .reduce((acc, i) => Math.max(acc, Number(i.code.split("-")[1]) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(2, "0")}`;
}

export function ResearchProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ResearchItem[]>(() => loadLocal("items", SEED_ITEMS));
  const [competencies, setCompetencies] = useState<Competency[]>(() => loadLocal("competencies", SEED_COMPETENCIES));
  const [social, setSocial] = useState<SocialConnection[]>(() => loadLocal("social", SEED_SOCIAL));
  const [decks, setDecks] = useState<Deck[]>(() => loadLocal("decks", SEED_DECKS));
  const [slides, setSlides] = useState<Slide[]>(() => loadLocal("slides", SEED_SLIDES));
  const [profile, setProfile] = useState<ResearchProfile>(() => loadLocal("profile", SEED_PROFILE));
  const [activity, setActivity] = useState<ActivityEntry[]>(() =>
    loadLocal("activity", [{ id: "act-init", message: "Arsip contoh RisetKu dimuat ke ruang kerja", timestamp: new Date().toISOString() }]),
  );

  const [itemModal, setItemModal] = useState<ItemModalState>({ open: false });
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() => loadSupabaseConfig());
  const [supabaseStatus, setSupabaseStatus] = useState<"disconnected" | "connecting" | "connected" | "error">("disconnected");
  const [supabaseMessage, setSupabaseMessage] = useState("Mode arsip browser lokal aktif. Hubungkan Supabase untuk sinkron lintas perangkat.");
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const clientRef = useRef<SupabaseClient | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = supabaseUser;

  useEffect(() => {
    localStorage.setItem(PREFIX + "items", JSON.stringify(items));
  }, [items]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "competencies", JSON.stringify(competencies));
  }, [competencies]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "social", JSON.stringify(social));
  }, [social]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "decks", JSON.stringify(decks));
  }, [decks]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "slides", JSON.stringify(slides));
  }, [slides]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "profile", JSON.stringify(profile));
  }, [profile]);
  useEffect(() => {
    localStorage.setItem(PREFIX + "activity", JSON.stringify(activity.slice(0, 40)));
  }, [activity]);

  const logActivity = useCallback((message: string) => {
    setActivity((prev) => [{ id: crypto.randomUUID(), message, timestamp: new Date().toISOString() }, ...prev].slice(0, 40));
  }, []);

  const handleRemoteError = useCallback((err: unknown) => {
    const message = err instanceof Error ? err.message : "Sinkronisasi Supabase gagal";
    toast.error(message);
    logActivity(`Peringatan sinkronisasi: ${message}`);
  }, [logActivity]);

  useEffect(() => {
    const saved = loadSupabaseConfig();
    if (!saved.url || !saved.anonKey) return;
    const client = getSupabaseClient(saved);
    clientRef.current = client;
    let active = true;
    (async () => {
      const check = await inspectSupabase(client);
      if (!active) return;
      if (check.ok) {
        const user = await getCurrentUser(client);
        if (!active) return;
        setSupabaseUser(user);
        setSupabaseStatus("connected");
        setSupabaseMessage(user ? `Terhubung ke Supabase sebagai ${user.email}` : "Proyek Supabase tersambung (mode baca publik; masuk akun untuk menulis).");
      } else {
        setSupabaseStatus("error");
        setSupabaseMessage(check.message);
      }
    })();
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setSupabaseUser(session?.user ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openItemModal = useCallback((kind?: ItemKind, item?: ResearchItem) => setItemModal({ open: true, kind, item }), []);
  const closeItemModal = useCallback(() => setItemModal({ open: false }), []);

  const saveItem = useCallback(
    async (draft: ItemDraft, file?: File, editingId?: string) => {
      const timestamp = new Date().toISOString();
      let uploaded: { filePath?: string; fileUrl?: string; fileName?: string } = {};
      if (file) {
        if (clientRef.current && userRef.current) {
          uploaded = { ...(await uploadResearchFile(clientRef.current, userRef.current.id, file)), fileName: file.name };
        } else {
          uploaded = { fileName: file.name };
          toast.info("Nama file dicatat. Hubungkan & masuk Supabase untuk menyimpan berkas PDF ke cloud.");
        }
      }
      let saved: ResearchItem;
      if (editingId) {
        const existing = items.find((it) => it.id === editingId);
        saved = { ...(existing ?? { id: editingId, code: "AN-00", createdAt: timestamp }), ...draft, ...uploaded, updatedAt: timestamp };
        setItems((prev) => prev.map((it) => (it.id === editingId ? saved : it)));
      } else {
        const id = `item-${crypto.randomUUID().slice(0, 8)}`;
        saved = { ...draft, ...uploaded, id, code: makeCode(draft.kind, items), createdAt: timestamp, updatedAt: timestamp };
        setItems((prev) => [saved, ...prev]);
      }
      logActivity(`${editingId ? "Memperbarui" : "Menambahkan"} ${draft.kind}: ${draft.title}`);
      if (clientRef.current && userRef.current) {
        try {
          await upsertRemoteItem(clientRef.current, userRef.current.id, saved);
          setLastSyncedAt(timestamp);
        } catch (err) {
          handleRemoteError(err);
        }
      }
      return saved;
    },
    [handleRemoteError, items, logActivity],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const target = items.find((i) => i.id === id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      if (target) logActivity(`Menghapus entri ${target.code} — ${target.title}`);
      if (clientRef.current && userRef.current) {
        try {
          await deleteRemoteItem(clientRef.current, userRef.current.id, id);
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError, items, logActivity],
  );

  const duplicateItem = useCallback(
    async (item: ResearchItem) => {
      const copy: ItemDraft = {
        ...item,
        title: `${item.title} (salinan)`,
        status: "Draf",
        isPublic: false,
      };
      const created = await saveItem(copy);
      toast.success(`Salinan ${item.code} dibuat sebagai ${created.code}`);
      return created;
    },
    [saveItem],
  );

  const importItems = useCallback(
    async (incoming: ResearchItem[]) => {
      const timestamp = new Date().toISOString();
      let working = [...items];
      const additions: ResearchItem[] = [];
      for (const raw of incoming) {
        if (!raw || typeof raw.title !== "string" || !raw.title.trim()) continue;
        const kind: ItemKind = raw.kind === "jurnal" || raw.kind === "paper" ? raw.kind : "analisis";
        const item: ResearchItem = {
          ...raw,
          id: `item-${crypto.randomUUID().slice(0, 8)}`,
          code: makeCode(kind, working),
          kind,
          authors: Array.isArray(raw.authors) ? raw.authors : [String(raw.authors || profile.name)],
          tags: Array.isArray(raw.tags) ? raw.tags : [],
          linkedCompetencies: Array.isArray(raw.linkedCompetencies) ? raw.linkedCompetencies : [],
          methodology: raw.methodology || "",
          findings: raw.findings || "",
          abstract: raw.abstract || "Diimpor tanpa ringkasan abstrak.",
          status: raw.status || "Draf",
          venue: raw.venue || "Impor eksternal",
          year: Number(raw.year) || 2026,
          isPublic: Boolean(raw.isPublic),
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        working.unshift(item);
        additions.push(item);
      }
      setItems((prev) => [...additions, ...prev]);
      if (clientRef.current && userRef.current) {
        for (const item of additions) {
          try {
            await upsertRemoteItem(clientRef.current, userRef.current.id, item);
          } catch (err) {
            handleRemoteError(err);
          }
        }
      }
      logActivity(`Mengimpor ${additions.length} dokumen ke arsip`);
      return additions.length;
    },
    [handleRemoteError, items, logActivity, profile.name],
  );

  const saveCompetency = useCallback(
    async (draft: CompetencyDraft, editingId?: string) => {
      const timestamp = new Date().toISOString();
      const saved: Competency = editingId
        ? ({ ...(competencies.find((c) => c.id === editingId) as Competency), ...draft, id: editingId, updatedAt: timestamp })
        : { ...draft, id: `cp-${crypto.randomUUID().slice(0, 8)}`, code: `CP-${competencies.length + 1}`, updatedAt: timestamp };
      setCompetencies((prev) => (editingId ? prev.map((c) => (c.id === editingId ? saved : c)) : [...prev, saved]));
      if (clientRef.current && userRef.current) {
        try {
          await upsertPayloadRow(clientRef.current, "competencies", userRef.current.id, saved.id, saved);
        } catch (err) {
          handleRemoteError(err);
        }
      }
      logActivity(`Menyimpan kompetensi: ${saved.name}`);
      return saved;
    },
    [competencies, handleRemoteError, logActivity],
  );

  const deleteCompetency = useCallback(
    async (id: string) => {
      setCompetencies((prev) => prev.filter((c) => c.id !== id));
      if (clientRef.current && userRef.current) {
        try {
          await deletePayloadRow(clientRef.current, "competencies", userRef.current.id, id);
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError],
  );

  const saveSocial = useCallback(
    async (draft: SocialDraft, editingId?: string) => {
      const saved: SocialConnection = {
        ...draft,
        id: editingId || `sc-${crypto.randomUUID().slice(0, 8)}`,
        updatedAt: new Date().toISOString(),
      };
      setSocial((prev) => (editingId ? prev.map((s) => (s.id === editingId ? saved : s)) : [...prev, saved]));
      if (clientRef.current && userRef.current) {
        try {
          await upsertPayloadRow(clientRef.current, "social_connections", userRef.current.id, saved.id, saved);
        } catch (err) {
          handleRemoteError(err);
        }
      }
      logActivity(`Memperbarui jejaring sosial: ${saved.name}`);
      return saved;
    },
    [handleRemoteError, logActivity],
  );

  const deleteSocial = useCallback(
    async (id: string) => {
      setSocial((prev) => prev.filter((s) => s.id !== id));
      if (clientRef.current && userRef.current) {
        try {
          await deletePayloadRow(clientRef.current, "social_connections", userRef.current.id, id);
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError],
  );

  const saveSlide = useCallback(
    async (draft: SlideDraft, editingId?: string) => {
      const saved: Slide = { ...draft, id: editingId || `sl-${crypto.randomUUID().slice(0, 8)}` };
      setSlides((prev) => (editingId ? prev.map((s) => (s.id === editingId ? saved : s)) : [...prev, saved]));
      if (clientRef.current && userRef.current) {
        try {
          await upsertPayloadRow(clientRef.current, "slides", userRef.current.id, saved.id, saved, { deck_external_id: saved.deckId });
        } catch (err) {
          handleRemoteError(err);
        }
      }
      return saved;
    },
    [handleRemoteError],
  );

  const duplicateSlide = useCallback(
    async (slide: Slide) => {
      const copy: Slide = { ...slide, id: `sl-${crypto.randomUUID().slice(0, 8)}`, title: `${slide.title} (salinan)` };
      setSlides((prev) => {
        const idx = prev.findIndex((s) => s.id === slide.id);
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });
      if (clientRef.current && userRef.current) {
        try {
          await upsertPayloadRow(clientRef.current, "slides", userRef.current.id, copy.id, copy, { deck_external_id: copy.deckId });
        } catch (err) {
          handleRemoteError(err);
        }
      }
      return copy;
    },
    [handleRemoteError],
  );

  const deleteSlide = useCallback(
    async (id: string) => {
      setSlides((prev) => prev.filter((s) => s.id !== id));
      if (clientRef.current && userRef.current) {
        try {
          await deletePayloadRow(clientRef.current, "slides", userRef.current.id, id);
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError],
  );

  const moveSlide = useCallback((id: string, direction: -1 | 1) => {
    setSlides((prev) => {
      const index = prev.findIndex((s) => s.id === id);
      if (index < 0) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.length || prev[target].deckId !== prev[index].deckId) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const saveDeck = useCallback(
    async (draft: DeckDraft) => {
      const saved: Deck = { ...draft, id: `deck-${crypto.randomUUID().slice(0, 8)}`, updatedAt: new Date().toISOString() };
      setDecks((prev) => [...prev, saved]);
      if (clientRef.current && userRef.current) {
        try {
          await upsertPayloadRow(clientRef.current, "decks", userRef.current.id, saved.id, saved);
        } catch (err) {
          handleRemoteError(err);
        }
      }
      return saved;
    },
    [handleRemoteError],
  );

  const deleteDeck = useCallback(
    async (deckId: string) => {
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      const removed = slides.filter((s) => s.deckId === deckId);
      setSlides((prev) => prev.filter((s) => s.deckId !== deckId));
      if (clientRef.current && userRef.current) {
        try {
          await deletePayloadRow(clientRef.current, "decks", userRef.current.id, deckId);
          for (const s of removed) await deletePayloadRow(clientRef.current, "slides", userRef.current.id, s.id);
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError, slides],
  );

  const saveProfile = useCallback(
    async (next: ResearchProfile) => {
      const stamped = { ...next, updatedAt: new Date().toISOString() };
      setProfile(stamped);
      logActivity("Memperbarui profil peneliti");
      if (clientRef.current && userRef.current) {
        try {
          await upsertRemoteProfile(clientRef.current, userRef.current.id, stamped);
        } catch (err) {
          handleRemoteError(err);
        }
      }
    },
    [handleRemoteError, logActivity],
  );

  const downloadJson = (data: unknown, name: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAll = useCallback(() => {
    downloadJson({ version: 1, exportedAt: new Date().toISOString(), items, competencies, social, decks, slides, profile }, `risetku-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success("Cadangan lengkap diunduh sebagai JSON");
  }, [competencies, decks, items, profile, slides, social]);

  const importAll = useCallback(
    async (raw: unknown) => {
      const data = raw as Partial<CloudBundle & { profile?: ResearchProfile }>;
      if (!data || (!Array.isArray(data.items) && !Array.isArray(data.slides))) throw new Error("Format file tidak dikenali sebagai cadangan RisetKu.");
      if (Array.isArray(data.items)) setItems(data.items);
      if (Array.isArray(data.competencies)) setCompetencies(data.competencies);
      if (Array.isArray(data.social)) setSocial(data.social);
      if (Array.isArray(data.decks)) setDecks(data.decks);
      if (Array.isArray(data.slides)) setSlides(data.slides);
      if (data.profile) setProfile(data.profile);
      logActivity("Memulihkan seluruh cadangan JSON ke perangkat");
    },
    [logActivity],
  );

  const resetDemo = useCallback(() => {
    setItems(SEED_ITEMS);
    setCompetencies(SEED_COMPETENCIES);
    setSocial(SEED_SOCIAL);
    setDecks(SEED_DECKS);
    setSlides(SEED_SLIDES);
    setProfile(SEED_PROFILE);
    logActivity("Mengembalikan seluruh konten contoh RisetKu");
    toast.success("Data contoh berhasil dipulihkan");
  }, [logActivity]);

  const connectSupabase = useCallback(
    async (config: SupabaseConfig) => {
      setSupabaseStatus("connecting");
      setSupabaseMessage("Memeriksa koneksi dan tabel RisetKu…");
      try {
        const client = getSupabaseClient(config);
        const check = await inspectSupabase(client);
        if (!check.ok) {
          setSupabaseStatus("error");
          setSupabaseMessage(check.message);
          return false;
        }
        clientRef.current = client;
        saveSupabaseConfig({ url: config.url.trim(), anonKey: config.anonKey.trim() });
        setSupabaseConfig({ url: config.url.trim(), anonKey: config.anonKey.trim() });
        const user = await getCurrentUser(client);
        setSupabaseUser(user);
        client.auth.onAuthStateChange((_event, session) => setSupabaseUser(session?.user ?? null));
        setSupabaseStatus("connected");
        setSupabaseMessage(user ? `Terhubung ke Supabase sebagai ${user.email}` : "Proyek Supabase tersambung. Masuk akun untuk sinkronisasi.");
        logActivity("Menghubungkan proyek Supabase");
        toast.success("Proyek Supabase berhasil terhubung");
        return true;
      } catch (err) {
        setSupabaseStatus("error");
        setSupabaseMessage(err instanceof Error ? err.message : "Koneksi Supabase gagal.");
        return false;
      }
    },
    [logActivity],
  );

  const disconnectSupabase = useCallback(() => {
    clientRef.current = null;
    clearSupabaseConfig();
    setSupabaseConfig({ url: "", anonKey: "" });
    setSupabaseUser(null);
    setSupabaseStatus("disconnected");
    setSupabaseMessage("Mode arsip browser lokal aktif. Hubungkan Supabase untuk sinkron lintas perangkat.");
    toast.info("Koneksi Supabase diputus. Data lokal tetap tersimpan di browser ini.");
  }, []);

  const loginSupabase = useCallback(
    async (email: string, password: string, mode: "login" | "register") => {
      const client = clientRef.current;
      if (!client) {
        toast.error("Simpan koneksi proyek Supabase terlebih dahulu.");
        return false;
      }
      const result = mode === "login" ? await signInSupabase(client, email, password) : await signUpSupabase(client, email, password);
      if (result.error) {
        toast.error(result.error);
        return false;
      }
      if ("needsConfirmation" in result && result.needsConfirmation) {
        toast.success("Akun dibuat. Cek email untuk konfirmasi sebelum masuk.");
        return true;
      }
      if (result.user) {
        setSupabaseUser(result.user);
        setSupabaseMessage(`Terhubung ke Supabase sebagai ${result.user.email}`);
        toast.success(`Masuk sebagai ${result.user.email}`);
      }
      return true;
    },
    [],
  );

  const logoutSupabase = useCallback(async () => {
    if (clientRef.current) await clientRef.current.auth.signOut();
    setSupabaseUser(null);
    setSupabaseMessage("Proyek Supabase tersambung (belum masuk akun).");
    toast.info("Keluar dari akun Supabase");
  }, []);

  const pushToSupabase = useCallback(async () => {
    if (!clientRef.current || !supabaseUser) {
      toast.error("Masuk ke akun Supabase terlebih dahulu untuk mengirim data.");
      return false;
    }
    try {
      const { counts } = await pushBundleToSupabase(clientRef.current, supabaseUser.id, {
        items,
        competencies,
        social,
        decks,
        slides,
        profile,
      });
      setLastSyncedAt(new Date().toISOString());
      logActivity(`Sinkronisasi naik: ${counts.arsip} arsip, ${counts.kompetensi} kompetensi, ${counts.slide} slide`);
      toast.success(`Terkirim ke Supabase: ${counts.arsip} arsip, ${counts.kompetensi} kompetensi, ${counts.slide} slide`);
      return true;
    } catch (err) {
      handleRemoteError(err);
      return false;
    }
  }, [competencies, decks, handleRemoteError, items, logActivity, profile, slides, social, supabaseUser]);

  const pullFromSupabase = useCallback(async () => {
    if (!clientRef.current || !supabaseUser) {
      toast.error("Masuk ke akun Supabase terlebih dahulu untuk menarik data.");
      return false;
    }
    try {
      const cloud = await pullBundleFromSupabase(clientRef.current, supabaseUser.id);
      const total = cloud.items.length + cloud.slides.length + cloud.competencies.length + cloud.social.length;
      if (total === 0) {
        toast.info("Belum ada data milik akun ini di Supabase. Gunakan “Kirim data lokal ke cloud” terlebih dahulu.");
        return false;
      }
      if (cloud.items.length) setItems(cloud.items);
      if (cloud.competencies.length) setCompetencies(cloud.competencies);
      if (cloud.social.length) setSocial(cloud.social);
      if (cloud.decks.length) setDecks(cloud.decks);
      if (cloud.slides.length) setSlides(cloud.slides);
      if (cloud.profile) setProfile(cloud.profile);
      setLastSyncedAt(new Date().toISOString());
      logActivity(`Sinkronisasi tarik dari Supabase: ${cloud.items.length} arsip diterima`);
      toast.success(`Data Supabase dimuat: ${cloud.items.length} arsip, ${cloud.slides.length} slide`);
      return true;
    } catch (err) {
      handleRemoteError(err);
      return false;
    }
  }, [handleRemoteError, logActivity, supabaseUser]);

  const openItemFile = useCallback(
    async (item: ResearchItem) => {
      if (!item.filePath && !item.fileUrl) {
        toast.info("Entri ini belum memiliki lampiran PDF.");
        return;
      }
      if (clientRef.current) await openResearchFile(clientRef.current, item);
      else if (item.fileUrl) window.open(item.fileUrl, "_blank", "noopener,noreferrer");
      else toast.info("File tersimpan di Supabase Storage. Hubungkan Supabase untuk membukanya.");
    },
    [],
  );

  const value = useMemo<ResearchContextValue>(
    () => ({
      items,
      competencies,
      social,
      decks,
      slides,
      profile,
      activity,
      itemModal,
      openItemModal,
      closeItemModal,
      supabaseModalOpen,
      setSupabaseModalOpen,
      searchOpen,
      setSearchOpen,
      saveItem,
      deleteItem,
      duplicateItem,
      importItems,
      saveCompetency,
      deleteCompetency,
      saveSocial,
      deleteSocial,
      saveSlide,
      duplicateSlide,
      deleteSlide,
      moveSlide,
      saveDeck,
      deleteDeck,
      saveProfile,
      exportAll,
      importAll,
      resetDemo,
      supabaseConfig,
      supabaseStatus,
      supabaseMessage,
      supabaseUser,
      lastSyncedAt,
      connectSupabase,
      disconnectSupabase,
      loginSupabase,
      logoutSupabase,
      pushToSupabase,
      pullFromSupabase,
      openItemFile,
    }),
    [
      activity, competencies, connectSupabase, decks, deleteCompetency, deleteDeck, deleteItem, deleteSlide, deleteSocial,
      disconnectSupabase, duplicateItem, duplicateSlide, exportAll, importAll, importItems, itemModal, items, lastSyncedAt,
      loginSupabase, logoutSupabase, moveSlide, openItemFile, profile, pullFromSupabase, pushToSupabase, resetDemo, saveCompetency,
      saveDeck, saveItem, saveProfile, saveSlide, saveSocial, searchOpen, slides, social, supabaseConfig, supabaseMessage,
      supabaseModalOpen, supabaseStatus, supabaseUser,
    ],
  );

  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>;
}

export function useResearch() {
  const ctx = useContext(ResearchContext);
  if (!ctx) throw new Error("useResearch harus dipakai di dalam ResearchProvider");
  return ctx;
}
