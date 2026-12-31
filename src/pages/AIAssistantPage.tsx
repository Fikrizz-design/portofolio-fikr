import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Bot, CheckCircle2, Download, Loader2, RotateCcw, Send, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { useResearch } from "@/context/ResearchContext";
import type { AiContextItem } from "@contracts/research";
import { downloadText } from "@/utils/export";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  citedCodes?: string[];
  local?: boolean;
  timestamp: string;
}

const CHAT_KEY = "risetku.chat.v1";
const STOPWORDS = new Set(["yang", "dan", "dari", "untuk", "dengan", "dalam", "apa", "bagaimana", "mengapa", "saya", "pada", "tentang", "apakah", "adalah", "ini", "itu", "di", "ke", "the", "and", "of"]);

const SUGGESTIONS = [
  "Apa benang merah antara analisis jaringan dan temuan tentang literasi AI?",
  "Dokumen mana yang paling kuat untuk dijadikan latar belakang paper baru?",
  "Apa saja kelemahan metodologis yang masih terlihat di arsip saya?",
  "Bandingkan temuan misinformasi krisis dengan audit bias data mobilitas.",
];

function scoreItem(q: string, title: string, summary: string, tags: string[]) {
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
  const hayTitle = title.toLowerCase();
  const hayTags = tags.join(" ").toLowerCase();
  const haySummary = summary.toLowerCase();
  return words.reduce((acc, w) => acc + (hayTitle.includes(w) ? 5 : 0) + (hayTags.includes(w) ? 4 : 0) + (haySummary.includes(w) ? 2 : 0), 0);
}

function localAssistantReply(question: string, pool: { code: string; title: string; summary: string; kind: string }[]) {
  const ranked = pool.map((d) => ({ d, score: scoreItem(question, d.title, d.summary, []) })).sort((a, b) => b.score - a.score);
  const top = ranked.filter((x) => x.score > 0).slice(0, 4).map((x) => x.d).slice(0, 4).length ? ranked.filter((x) => x.score > 0).slice(0, 4).map((x) => x.d) : pool.slice(0, 4);
  if (!top.length) return "Belum ada dokumen pada cakupan arsip yang dipilih. Aktifkan cakupan Analisis, Jurnal, atau Paper di panel samping.";
  return `Jawaban lokal berbasis pencocokan arsip (model cloud sedang tidak tersedia):\n\nBerdasarkan arsip yang Anda pilih, dokumen yang paling relevan dengan pertanyaan ini adalah:\n${top.map((d) => `• [${d.code}] ${d.title} — ${d.summary.slice(0, 190)}${d.summary.length > 190 ? "…" : ""}`).join("\n")}\n\nUntuk analisis mendalam (sintesis argumen, perbandingan kritis, dan penalaran lintas dokumen), layanan model cloud perlu aktif. Anda tetap dapat membuka dokumen di atas melalui label sumber di bawah.\n\nApakah Anda ingin mencoba mengirim ulang pertanyaan ini setelah layanan AI tersambung?`;
}

function renderInline(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
  );
}

function MessageText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="message-rich">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter(Boolean);
        if (lines.length >= 1 && lines.every((l) => /^[-•*]\s+/.test(l.trim()) || /^\d+[.)]\s+/.test(l.trim()))) {
          return <ul key={bi}>{lines.map((l, i) => <li key={i}>{renderInline(l.replace(/^[-•*]\s+|^\d+[.)]\s+/, ""))}</li>)}</ul>;
        }
        return <p key={bi}>{block.split("\n").map((line, li, arr) => <span key={li}>{renderInline(line)}{li < arr.length - 1 && <br />}</span>)}</p>;
      })}
    </div>
  );
}

export default function AIAssistantPage() {
  const { items, competencies } = useResearch();
  const [searchParams] = useSearchParams();
  const [scopes, setScopes] = useState({ analisis: true, jurnal: true, paper: true, kompetensi: true });
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return [];
  });
  const [notice, setNotice] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prefillDone = useRef(false);
  const askMutation = trpc.ai.ask.useMutation();
  const statusQuery = trpc.ai.status.useQuery(undefined, { retry: false, staleTime: 60_000 });

  useEffect(() => {
    if (prefillDone.current) return;
    prefillDone.current = true;
    const q = searchParams.get("q");
    const itemId = searchParams.get("item");
    if (q) setQuestion(q);
    else if (itemId) {
      const item = items.find((i) => i.id === itemId);
      if (item) setQuestion(`Jelaskan kontribusi, metode, dan hubungan dokumen ${item.code} (${item.title}) dengan arsip saya lainnya.`);
    }
  }, [searchParams, items]);

  useEffect(() => {
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40))); } catch { /* ignore quota */ }
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  const contextItems = useMemo<AiContextItem[]>(() => {
    const pool: (AiContextItem & { rawSummary: string })[] = [];
    for (const it of items) {
      if (!scopes[it.kind]) continue;
      pool.push({ code: it.code, kind: it.kind, title: it.title, year: it.year, summary: `${it.abstract} Temuan: ${it.findings}`, rawSummary: it.abstract, methodology: it.methodology, tags: it.tags });
    }
    if (scopes.kompetensi) {
      for (const c of competencies) {
        pool.push({ code: c.code, kind: "kompetensi", title: c.name, year: c.years, summary: c.summary, rawSummary: c.summary, methodology: `Alat: ${c.tools.join(", ")}`, tags: [c.domain, ...c.tools] });
      }
    }
    const ranked = [...pool].sort((a, b) => scoreItem(question || "jaringan kebijakan", b.title, b.rawSummary, b.tags) - scoreItem(question || "jaringan kebijakan", a.title, a.rawSummary, a.tags));
    return ranked.slice(0, 24).map(({ rawSummary: _r, ...rest }) => rest);
  }, [items, competencies, scopes, question]);

  const sendQuestion = async (text: string) => {
    const clean = text.trim();
    if (clean.length < 3 || askMutation.isPending) return;
    setQuestion("");
    setNotice("");
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: clean, timestamp: new Date().toISOString() };
    const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await askMutation.mutateAsync({ question: clean, history, context: contextItems });
      if (res.ok) {
        setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: res.text, model: res.model, citedCodes: res.citedCodes, timestamp: new Date().toISOString() }]);
      } else {
        setNotice(res.message);
        const pool = contextItems.map((c) => ({ code: c.code, title: c.title, summary: c.summary, kind: c.kind }));
        setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: localAssistantReply(clean, pool), local: true, timestamp: new Date().toISOString() }]);
      }
    } catch {
      const msg = "Tidak dapat menghubungi server asisten AI dari browser ini. Anda tetap dapat menelusuri hasil penelusuran lokal di bawah.";
      setNotice(msg);
      const pool = contextItems.map((c) => ({ code: c.code, title: c.title, summary: c.summary, kind: c.kind }));
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: localAssistantReply(clean, pool), local: true, timestamp: new Date().toISOString() }]);
    }
  };

  const resolveCitation = (code: string) => {
    const it = items.find((i) => i.code === code);
    if (it) return { to: `/${it.kind === "paper" ? "paper" : it.kind}?open=${it.id}`, title: it.title };
    const cp = competencies.find((c) => c.code === code);
    if (cp) return { to: `/kompetensi?focus=${cp.id}`, title: cp.name };
    return null;
  };

  const exportChat = () => {
    if (!messages.length) return;
    const md = ["# Percakapan RisetKu AI", `Diekspor: ${new Date().toLocaleString("id-ID")}`, "", ...messages.map((m) => `## ${m.role === "user" ? "Saya" : "RisetKu AI"} (${new Date(m.timestamp).toLocaleString("id-ID")})\n\n${m.content}\n`)].join("\n");
    downloadText(md, `risetku-percakapan-${new Date().toISOString().slice(0, 10)}.md`);
    toast.success("Percakapan diunduh sebagai Markdown");
  };

  return (
    <div className="ai-page">
      <header className="page-head">
        <div>
          <span className="eyebrow">ASISTEN AI RISETKU</span>
          <h1>Bertanya langsung pada arsip Anda.</h1>
          <p className="lead">Asisten membaca konteks analisis, jurnal, paper, dan kompetensi yang Anda izinkan, lalu menjawab dengan sitasi kode dokumen.</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={exportChat} disabled={!messages.length}><Download size={16} /> Simpan chat</button>
          <button type="button" className="btn btn-ghost" onClick={() => { if (window.confirm("Bersihkan seluruh riwayat percakapan di perangkat ini?")) { setMessages([]); localStorage.removeItem(CHAT_KEY); } }}><RotateCcw size={15} /> Bersihkan</button>
        </div>
      </header>

      <div className="ai-workspace">
        <aside className="ai-context-panel">
          <div className={`ai-status-card ${statusQuery.data?.available ? "available" : "offline"}`}>
            <div className="ai-status-head">
              {statusQuery.isLoading ? <Loader2 size={17} className="spin" /> : statusQuery.data?.available ? <CheckCircle2 size={17} /> : <Bot size={17} />}
              <strong>{statusQuery.isLoading ? "Memeriksa model…" : statusQuery.data?.available ? "Model cloud tersedia" : "Mode cadangan aktif"}</strong>
            </div>
            <p>{statusQuery.data?.available ? `Model: ${statusQuery.data.defaultModelId}` : statusQuery.data?.message || "Koneksi model belum terverifikasi. Sistem otomatis beralih ke penelusuran lokal bila panggilan gagal."}</p>
          </div>

          <div className="scope-box">
            <span className="mono-label">CAKUPAN KONTEKS YANG DIBACA</span>
            {(
              [
                ["analisis", "Analisis", items.filter((i) => i.kind === "analisis").length],
                ["jurnal", "Jurnal & memo", items.filter((i) => i.kind === "jurnal").length],
                ["paper", "Paper", items.filter((i) => i.kind === "paper").length],
                ["kompetensi", "Kompetensi", competencies.length],
              ] as const
            ).map(([key, label, count]) => (
              <label className="check-line" key={key}>
                <input type="checkbox" checked={scopes[key]} onChange={(e) => setScopes((prev) => ({ ...prev, [key]: e.target.checked }))} />
                <span>{label}</span><em className="mono">{count}</em>
              </label>
            ))}
          </div>

          <div className="context-preview">
            <span className="mono-label">{contextItems.length} DOKUMEN DALAM KONTEKS</span>
            <div className="context-chip-list">
              {contextItems.slice(0, 8).map((c) => <span className="tag" key={c.code} title={c.title}>{c.code}</span>)}
              {contextItems.length > 8 && <span className="tag">+{contextItems.length - 8}</span>}
            </div>
            <p className="form-hint">Sistem memprioritaskan dokumen yang paling sesuai dengan kata kunci pertanyaan Anda. AI tidak mengarang DOI; klaim luar arsip ditandai khusus.</p>
          </div>
        </aside>

        <div className="ai-chat-panel">
          <div className="chat-thread">
            {messages.length === 0 ? (
              <div className="ai-welcome">
                <span className="ai-orb"><Sparkles size={28} /></span>
                <h2>Selamat datang di meja tanya riset.</h2>
                <p>Tanyakan hubungan antar-temuan, cari celah penelitian, minta kritik metode, atau rangkum kesamaan beberapa paper. Jawaban menyertakan tautan ke dokumen sumber.</p>
                <div className="suggestion-grid">
                  {SUGGESTIONS.map((s) => <button type="button" key={s} onClick={() => sendQuestion(s)}><Sparkles size={14} /><span>{s}</span></button>)}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`chat-message msg-${m.role}`}>
                  <div className="msg-avatar">{m.role === "user" ? <User size={16} /> : <Bot size={16} />}</div>
                  <div className="msg-bubble">
                    <div className="msg-meta"><strong>{m.role === "user" ? "Anda" : m.local ? "RisetKu · Penelusuran lokal" : "RisetKu AI"}</strong>{m.model && <span className="mono">{m.model}</span>}</div>
                    <MessageText text={m.content} />
                    {m.citedCodes && m.citedCodes.length > 0 && (
                      <div className="citation-chips">
                        <span className="mono-label">SUMBER DI ARSIP</span>
                        <div className="button-row">
                          {m.citedCodes.map((code) => {
                            const target = resolveCitation(code);
                            return target ? <Link key={code} to={target.to} className="citation-chip" title={target.title}>[{code}]</Link> : <span key={code} className="tag">{code}</span>;
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {askMutation.isPending && (
              <div className="chat-message msg-assistant">
                <div className="msg-avatar"><Bot size={16} /></div>
                <div className="msg-bubble thinking-bubble"><Loader2 size={16} className="spin" /><span>Membaca konteks arsip dan menyusun jawaban…</span></div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {notice && <div className="ai-degradation-banner" role="status"><strong>Informasi layanan AI:</strong> {notice}</div>}

          <form className="chat-composer" onSubmit={(e) => { e.preventDefault(); sendQuestion(question); }}>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendQuestion(question);
                }
              }}
              placeholder="Tulis pertanyaan untuk arsip Anda… (Enter untuk kirim, Shift+Enter baris baru)"
              aria-label="Pertanyaan untuk asisten AI"
            />
            <div className="composer-bottom">
              <span className="form-hint">Konteks terkirim ke model melalui server situs, bukan langsung ke API publik.</span>
              <button type="submit" className="btn btn-dark" disabled={question.trim().length < 3 || askMutation.isPending}>
                {askMutation.isPending ? <Loader2 size={16} className="spin" /> : <Send size={16} />} Kirim
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
