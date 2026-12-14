"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AI_MODELS,
  ALLOWED_EXT,
  ALLOWED_MIME,
  MAX_FILE_SIZE,
  MAX_FILES,
  MAX_TOTAL_SIZE,
  STORAGE_KEY,
  THINKING_KEY,
  THINKING_LEVELS,
  ENDPOINT_KEY,
  extOf,
  formatBytes,
  isImageName,
  renderMarkdown,
  type ThinkingId,
} from "@/lib/data";
import { BrandDots } from "@/components/Shell";

interface AttachmentMeta {
  name: string;
  size: number;
  type: string;
  previewUrl: string | null;
}
interface Attachment extends AttachmentMeta {
  id: string;
  /** data URL for images; extracted text for txt/md-family documents */
  dataUrl?: string;
  text?: string;
}
interface Msg {
  role: "user" | "assistant";
  content: string;
  at: number;
  meta?: string;
  attachments?: AttachmentMeta[];
}
interface Conversation {
  id: string;
  title: string;
  messages: Msg[];
  updatedAt: number;
}

const SUGGESTIONS = [
  { prompt: "Jelaskan konsep API Router untuk menghubungkan banyak model AI dalam satu paragraf singkat.", title: "Jelaskan konsep API Router AI dengan sederhana." },
  { prompt: "Bantu saya membuat struktur proyek website HTML, CSS, dan JavaScript.", title: "Bantu saya membuat proyek coding." },
  { prompt: "Buatkan rencana belajar yang terstruktur untuk minggu ini.", title: "Buat rencana belajar yang terstruktur." },
  { prompt: "Berikan tiga ide proyek akhir pekan yang menggunakan AI gratis.", title: "Temukan ide proyek AI yang menarik." },
];

const TEXT_EXT = new Set(["txt", "md", "json", "csv", "js", "ts", "py", "html", "css", "java", "cpp", "sql", "xml"]);

function uid() {
  return "c_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function autoTitle(msg: string): string {
  const text = String(msg || "").replace(/\s+/g, " ").trim();
  if (!text) return "Percakapan Baru";
  return text.length > 48 ? text.slice(0, 48).trim() + "…" : text;
}

// Ported from source: canvas downscale, max 960px, JPEG q0.8; gif/svg passthrough.
function compressImageToDataURL(file: File, maxDim = 960, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type === "image/gif" || file.type === "image/svg+xml") {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(objUrl);
        resolve(out);
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error("Gagal membaca gambar.")); };
    img.src = objUrl;
  });
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState<ThinkingId>("medium");
  const [thinkingOpen, setThinkingOpen] = useState(false);
  const [streamText, setStreamText] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2600);
  }, []);

  const persist = useCallback((convs: Conversation[], act: string | null) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ conversations: convs, activeId: act }));
    } catch {
      toast("Penyimpanan browser penuh.");
    }
  }, [toast]);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.conversations)) setConversations(data.conversations);
        if (typeof data.activeId === "string") setActiveId(data.activeId);
      }
    } catch { /* ignore */ }
    try {
      const t = localStorage.getItem(THINKING_KEY);
      if (t && THINKING_LEVELS.some((x) => x.id === t)) setThinking(t as ThinkingId);
    } catch { /* ignore */ }
  }, []);

  // Sidebar (Shell) and this page share localStorage; re-read when pathname
  // returns so renames/deletes made in the sidebar show up here.
  useEffect(() => {
    const onFocus = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data.conversations)) setConversations(data.conversations);
        if (typeof data.activeId === "string") setActiveId(data.activeId);
      } catch { /* ignore */ }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const active = conversations.find((c) => c.id === activeId) || null;
  const thinkInfo = THINKING_LEVELS.find((t) => t.id === thinking) || THINKING_LEVELS[1];

  const scrollBottom = useCallback(() => {
    const m = messagesRef.current;
    if (m) m.scrollTop = m.scrollHeight;
  }, []);

  useEffect(() => { scrollBottom(); }, [activeId, active?.messages.length, streamText, busy]);

  const autoResize = () => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
  };

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    const next = [...attachments];
    let total = next.reduce((s, a) => s + a.size, 0);
    for (const file of list) {
      if (next.length >= MAX_FILES) { toast(`Maksimal ${MAX_FILES} file per pesan.`); break; }
      const ext = extOf(file.name);
      if (!ALLOWED_EXT.includes(ext) && !ALLOWED_MIME.has(file.type) && !file.type.startsWith("image/")) {
        toast(`Jenis file "${ext || file.name}" tidak didukung.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) { toast(`"${file.name}" melebihi batas ${formatBytes(MAX_FILE_SIZE)} per file.`); continue; }
      if (total + file.size > MAX_TOTAL_SIZE) { toast(`Total lampiran melebihi ${formatBytes(MAX_TOTAL_SIZE)}.`); break; }
      const isImg = isImageName(file.name, file.type);
      const att: Attachment = {
        id: uid(),
        name: file.name,
        size: file.size,
        type: file.type || "",
        previewUrl: null,
      };
      if (isImg) {
        try {
          att.dataUrl = await compressImageToDataURL(file);
          att.previewUrl = att.dataUrl;
        } catch { att.previewUrl = null; }
      } else if (TEXT_EXT.has(ext) || (file.type || "").startsWith("text/")) {
        try { att.text = (await readAsText(file)).slice(0, 24_000); } catch { /* ignore */ }
      }
      next.push(att);
      total += file.size;
    }
    setAttachments(next);
  };

  const removeAttachment = (id: string) => setAttachments((a) => a.filter((x) => x.id !== id));

  const pickThinking = (id: ThinkingId) => {
    setThinking(id);
    try { localStorage.setItem(THINKING_KEY, id); } catch { /* ignore */ }
    setThinkingOpen(false);
  };

  // Client-side simulated streaming, exactly like the source: server answers
  // stream:false, this effect types it out (respecting reduced motion).
  const streamAssistant = (fullText: string) =>
    new Promise<void>((resolve) => {
      const text = String(fullText || "");
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!text || reduced) { setStreamText(text); resolve(); return; }
      let i = 0;
      const step = Math.max(3, Math.ceil(text.length / 42));
      const tick = () => {
        i = Math.min(text.length, i + step);
        setStreamText(text.slice(0, i));
        scrollBottom();
        if (i < text.length) setTimeout(tick, 18);
        else resolve();
      };
      tick();
    });

  const send = async () => {
    if (busy) return;
    const text = prompt.trim();
    if (!text && attachments.length === 0) return;

    const attsForMsg: AttachmentMeta[] = attachments.map((a) => ({ name: a.name, size: a.size, type: a.type, previewUrl: a.previewUrl }));
    const attsPayload = attachments.map((a) => ({ name: a.name, size: a.size, type: a.type, previewUrl: a.previewUrl, dataUrl: a.dataUrl, text: a.text }));

    let convs = conversations;
    let conv = convs.find((c) => c.id === activeId) || null;
    if (!conv) {
      conv = { id: uid(), title: "Percakapan Baru", messages: [], updatedAt: Date.now() };
      convs = [conv, ...convs];
    }
    const userCount = conv.messages.filter((m) => m.role === "user").length;
    const userMsg: Msg = { role: "user", content: text || "(lampiran)", attachments: attsForMsg, at: Date.now() };
    const updated: Conversation = {
      ...conv,
      title: userCount === 0 ? autoTitle(text || attsForMsg[0]?.name || "Percakapan") : conv.title,
      messages: [...conv.messages, userMsg],
      updatedAt: Date.now(),
    };
    convs = convs.map((c) => (c.id === updated.id ? updated : c));
    setConversations(convs);
    setActiveId(updated.id);
    persist(convs, updated.id);
    setPrompt("");
    setAttachments([]);
    requestAnimationFrame(autoResize);

    setBusy(true);
    let replyText: string;
    let metaSuffix = "";
    try {
      const endpoint = (() => { try { return localStorage.getItem(ENDPOINT_KEY) || ""; } catch { return ""; } })();
      const apiMessages = updated.messages.map((m) => ({
        role: m.role,
        content: m.content,
        attachments: m === userMsg ? attsPayload : (m.attachments || []).map((a) => ({ name: a.name, size: a.size, type: a.type })),
      }));
      const res = await fetch(endpoint || "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thinkingLevel: thinking, reasoningEffort: thinking, messages: apiMessages }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Permintaan ke AI gagal (${res.status}).`);
      replyText = String(data?.content || "").trim() || "(Respons kosong dari AI.)";
      if (data?.imageDelivered) metaSuffix = "";
    } catch (err: any) {
      replyText = err instanceof Error ? err.message : "Terjadi kesalahan. Silakan coba lagi.";
    }
    const modelName = (window as any).__bil?.model ? (AI_MODELS.find((m) => m.id === (window as any).__bil.model)?.name || "Model AI") : "Model AI";
    const aiMsg: Msg = { role: "assistant", content: replyText, meta: `${modelName} · Berpikir: ${thinkInfo.label}`, at: Date.now() };
    const finalConv: Conversation = { ...updated, messages: [...updated.messages, aiMsg], updatedAt: Date.now() };
    const finalConvs = convs.map((c) => (c.id === finalConv.id ? finalConv : c));
    setConversations(finalConvs);
    persist(finalConvs, finalConv.id);
    setBusy(false);
    setStreamText("");
    await streamAssistant(replyText);
    setStreamText(null);
  };

  const showWelcome = !active || active.messages.length === 0;

  return (
    <section
      className="chat-view"
      id="chatView"
      onDragEnter={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
    >
      <div className="messages" id="messages" ref={messagesRef} aria-live="polite">
        {showWelcome ? (
          <div className="welcome" id="welcome">
            <div className="welcome-mark" aria-hidden="true"><BrandDots size="lg" /></div>
            <h1>Apa yang bisa saya bantu?</h1>
            <p>Selamat datang di Bilhatestudyright. Satu ruang kerja chatbot berbasis gratis untuk belajar, menulis, berpikir, dan membangun sesuatu.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  className="suggestion"
                  data-prompt={s.prompt}
                  onClick={() => { setPrompt(s.prompt); requestAnimationFrame(() => { autoResize(); inputRef.current?.focus(); }); }}
                >
                  <strong>{s.title}</strong>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {active.messages.map((m, idx) => (
              <MessageRow key={idx} msg={m} onImage={(src, cap) => setLightbox({ src, caption: cap })} />
            ))}
            {streamText !== null && (
              <div className="message-row assistant is-new">
                <div className="message-avatar" aria-hidden="true"><span className="ai-dots"><i /><i /><i /><i /></span></div>
                <div className="bubble-wrap">
                  <div className="bubble" dangerouslySetInnerHTML={{ __html: renderMarkdown(streamText) + '<span class="stream-cursor" aria-hidden="true"></span>' }} />
                </div>
              </div>
            )}
          </>
        )}
        {busy && streamText === null && (
          <div className="message-row assistant">
            <div className="message-avatar" aria-hidden="true"><span className="ai-dots"><i /><i /><i /><i /></span></div>
            <div className="bubble-wrap"><div className="bubble typing-bubble" aria-label="AI sedang mengetik"><i /><i /><i /></div></div>
          </div>
        )}
      </div>

      <div className="composer-area">
        <div className="composer" id="composer">
          {attachments.length > 0 && (
            <div className="attachments-preview" id="attachmentsPreview">
              {attachments.map((att) => (
                <div className="attachment-chip" key={att.id}>
                  <div
                    className={"attachment-preview" + (att.previewUrl ? " is-image" : "")}
                    title={att.previewUrl ? "Klik untuk melihat foto" : undefined}
                    role={att.previewUrl ? "button" : undefined}
                    tabIndex={att.previewUrl ? 0 : undefined}
                    onClick={() => att.previewUrl && setLightbox({ src: att.previewUrl, caption: att.name + " · " + formatBytes(att.size) })}
                  >
                    {att.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={att.previewUrl} alt={att.name} />
                    ) : (
                      (extOf(att.name) || "FILE").toUpperCase().slice(0, 4)
                    )}
                  </div>
                  <div className="attachment-info">
                    <span className="attachment-name" title={att.name}>{att.name}</span>
                    <span className="attachment-size">{formatBytes(att.size)}</span>
                  </div>
                  <button type="button" className="attachment-remove" title="Hapus" aria-label="Hapus lampiran" onClick={() => removeAttachment(att.id)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea
            id="promptInput"
            ref={inputRef}
            placeholder="Pesan ke Bilhatestudyright..." aria-label="Pesan"
            rows={1}
            value={prompt}
            onChange={(e) => { setPrompt(e.target.value); autoResize(); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
            }}
          />
          <div className="composer-actions">
            <div className="composer-left">
              <button type="button" className="tool-btn" id="attachBtn" title="Lampirkan file atau gambar" aria-label="Lampirkan file" onClick={() => fileRef.current?.click()}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
              </button>
              <input
                type="file"
                id="fileInput"
                ref={fileRef}
                hidden
                multiple
                accept=".pdf,.txt,.md,.json,.csv,.xlsx,.xls,.doc,.docx,.ppt,.pptx,.zip,.js,.ts,.py,.html,.css,.png,.jpg,.jpeg,.webp,.gif,.svg,image/*"
                onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
              />
            </div>
            <div className="composer-right">
              <div className="thinking-wrap">
                <button type="button" className="thinking-trigger" id="thinkingTrigger" aria-haspopup="listbox" aria-expanded={thinkingOpen} title="Atur tingkat berpikir AI" onClick={() => setThinkingOpen(!thinkingOpen)}>
                  <span className="thinking-bars" id="thinkingBars" data-level={thinking} aria-hidden="true"><i /><i /><i /><i /></span>
                  <span id="thinkingLabel">Berpikir: {thinkInfo.label}</span>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </button>
                <div className={"thinking-menu" + (thinkingOpen ? " open" : "")} id="thinkingMenu" role="listbox" aria-label="Tingkat berpikir">
                  <div className="thinking-menu-head">Tingkat Penalaran</div>
                  <div id="thinkingOptions">
                    {THINKING_LEVELS.map((t) => (
                      <button key={t.id} type="button" role="option" aria-selected={t.id === thinking} className={"thinking-opt" + (t.id === thinking ? " selected" : "")} onClick={() => pickThinking(t.id)}>
                        <span><span className="thinking-opt-title">{t.label}</span><span className="thinking-opt-desc">{t.desc}</span></span>{t.id === thinking && <span className="check">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button type="button" className="send-btn" id="sendBtn" title="Kirim" aria-label="Kirim" disabled={busy || (!prompt.trim() && attachments.length === 0)} onClick={send}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></svg>
              </button>
            </div>
          </div>
        </div>
        <div className="composer-disclaimer">Bilhatestudyright dapat membuat kesalahan. Periksa kembali informasi penting.</div>
      </div>

      <div className={"drag-overlay" + (dragOver ? " show" : "")} id="dragOverlay" aria-hidden="true">
        <div className="drag-content">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
          <p>Lepaskan untuk melampirkan file</p>
        </div>
      </div>

      {lightbox && (
        <div className="modal show" id="imageModal" role="dialog" aria-modal="true" aria-label="Pratinjau gambar" onClick={() => setLightbox(null)}>
          <div className="lightbox-box" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img id="lightboxImg" src={lightbox.src} alt={lightbox.caption} />
            <div className="lightbox-bar"><span id="lightboxCaption">{lightbox.caption}</span></div>
            <button type="button" className="btn btn-secondary" onClick={() => setLightbox(null)}>Tutup</button>
          </div>
        </div>
      )}
      <div className={"toast" + (toastMsg ? " show" : "")} role="status" aria-live="polite">{toastMsg}</div>
    </section>
  );
}

function MessageRow({ msg, onImage }: { msg: Msg; onImage: (src: string, cap: string) => void }) {
  const isUser = msg.role === "user";
  return (
    <div className={"message-row " + (isUser ? "user" : "assistant")}>
      <div className="message-avatar" aria-hidden="true">
        {isUser ? <span className="brand-dots sm"><i /><i /><i /><i /></span> : <span className="ai-dots"><i /><i /><i /><i /></span>}
      </div>
      <div className="bubble-wrap">
        {msg.attachments && msg.attachments.length > 0 && (
          <div className="msg-attachments">
            {msg.attachments.map((att, i) =>
              att.previewUrl ? (
                <div
                  key={i}
                  className="msg-image-card"
                  role="button"
                  tabIndex={0}
                  title="Klik untuk melihat foto"
                  onClick={() => onImage(att.previewUrl as string, att.name + " · " + formatBytes(att.size))}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={att.previewUrl} alt={att.name} />
                  <div className="msg-image-cap">{att.name}</div>
                </div>
              ) : (
                <div className="msg-attachment" key={i}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                  <span>{att.name} · {formatBytes(att.size)}</span>
                </div>
              ),
            )}
          </div>
        )}
        <div className="bubble" dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content || "") }} />
        {!isUser && msg.meta && <div className="msg-meta-tag">{msg.meta}</div>}
      </div>
    </div>
  );
}
