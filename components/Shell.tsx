"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AI_MODELS,
  FOUNDER_CONFIG,
  STORAGE_KEY,
  THEME_KEY,
  MODEL_KEY,
  THINKING_KEY,
  ENDPOINT_KEY,
  type ThinkingId,
} from "@/lib/data";

interface ConvMessage {
  role: "user" | "assistant";
  content: string;
  at: number;
  meta?: string;
  attachments?: { name: string; size: number; type: string; previewUrl: string | null }[];
}
interface Conversation {
  id: string;
  title: string;
  messages: ConvMessage[];
  updatedAt: number;
}

const NAV = [
  { id: "chat", label: "Chat", href: "/", icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
  { id: "models", label: "Models", href: "/models", icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></> },
  { id: "lab", label: "API Lab", href: "/lab", icon: <><path d="M10 2v7.31" /><path d="M14 9.3V1.99" /><path d="M8.5 2h7" /><path d="M14 9.3a6.5 6.5 0 1 1-4 0" /><path d="M5.52 16h12.96" /></> },
  { id: "usage", label: "Usage", href: "/usage", icon: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></> },
  { id: "docs", label: "Docs", href: "/docs", icon: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 0-3-3h7z" /></> },
  { id: "status", label: "Status", href: "/status", icon: <><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></> },
  { id: "about", label: "Founder & Sosial", href: "/founder", icon: <><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" /><circle cx="12" cy="7" r="4" /></> },
];

function activeNav(pathname: string): string {
  if (pathname === "/") return "chat";
  const seg = pathname.split("/").filter(Boolean)[0] || "chat";
  return seg === "founder" ? "about" : seg;
}

export function BrandDots({ size }: { size?: "sm" | "lg" }) {
  return (
    <span className={"brand-dots" + (size ? " " + size : "")} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [model, setModel] = useState("gemini-2.5-flash");
  const [thinking, setThinking] = useState<ThinkingId>("medium");
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState("");
  const [renameTarget, setRenameTarget] = useState<Conversation | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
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

  // Initial load (client-only): conversations + prefs, same keys as source.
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
      const t = localStorage.getItem(THEME_KEY);
      if (t === "light" || t === "dark") {
        setTheme(t);
        document.documentElement.dataset.theme = t;
      }
    } catch { /* ignore */ }
    try {
      const m = localStorage.getItem(MODEL_KEY);
      if (m && AI_MODELS.some((x) => x.id === m && x.status === "available")) setModel(m);
    } catch { /* ignore */ }
    try {
      const t = localStorage.getItem(THINKING_KEY);
      if (t) setThinking(t as ThinkingId);
    } catch { /* ignore */ }
  }, []);

  // Keep model/thinking in window for the workspace page + lab snippets.
  useEffect(() => {
    (window as any).__bil = { model, thinking, toast };
  }, [model, thinking, toast]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  };

  const pickModel = (id: string, status: string) => {
    if (status !== "available") {
      toast("Model ini berstatus Coming Soon dan belum dapat dipilih.");
      return;
    }
    setModel(id);
    try { localStorage.setItem(MODEL_KEY, id); } catch { /* ignore */ }
    setModelMenuOpen(false);
    toast("Model aktif diganti.");
  };

  const newChat = () => {
    const existing = conversations.find((c) => c.messages.length === 0);
    if (existing) {
      setActiveId(existing.id);
    } else {
      const conv: Conversation = { id: "c_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8), title: "Percakapan Baru", messages: [], updatedAt: Date.now() };
      const next = [conv, ...conversations];
      setConversations(next);
      setActiveId(conv.id);
      persist(next, conv.id);
    }
    setSidebarOpen(false);
    router.push("/");
  };

  const switchConv = (id: string) => {
    setActiveId(id);
    persist(conversations, id);
    setSidebarOpen(false);
    router.push("/");
  };

  const doRename = () => {
    if (!renameTarget) return;
    const clean = renameValue.trim().slice(0, 80);
    if (!clean) return;
    const next = conversations.map((c) => (c.id === renameTarget.id ? { ...c, title: clean, updatedAt: Date.now() } : c));
    setConversations(next);
    persist(next, activeId);
    setRenameTarget(null);
  };

  const doDelete = () => {
    if (!deleteTarget) return;
    const next = conversations.filter((c) => c.id !== deleteTarget.id);
    const act = activeId === deleteTarget.id ? (next[0]?.id || null) : activeId;
    setConversations(next);
    setActiveId(act);
    persist(next, act);
    setDeleteTarget(null);
  };

  const doClearAll = () => {
    setConversations([]);
    setActiveId(null);
    persist([], null);
    setClearAllOpen(false);
    toast("Seluruh riwayat dihapus.");
  };

  const currentModel = AI_MODELS.find((m) => m.id === model) || AI_MODELS[0];
  const filteredModels = AI_MODELS.filter((m) => {
    const q = modelSearch.trim().toLowerCase();
    return !q || (m.name + " " + m.provider + " " + m.id).toLowerCase().includes(q);
  });
  const nav = activeNav(pathname);
  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className={"app" + (sidebarOpen ? " kb-open" : "")}>
      <aside id="sidebar" className={"sidebar" + (sidebarOpen ? " open" : "")} aria-label="Sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true"><BrandDots /></div>
          <div className="brand-text">
            <div className="brand-name">Bilhatestudyright</div>
            <div className="brand-sub">AI Workspace</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              className={"nav-item" + (nav === n.id ? " active" : "")}
              onClick={() => setSidebarOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{n.icon}</svg>
              {n.label}
            </Link>
          ))}
          <button type="button" className="nav-item" id="newChatBtn" onClick={newChat}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Percakapan Baru
          </button>
        </nav>

        <div className="sidebar-section">Recent</div>
        <div className="conv-list" id="convList">
          {sorted.length === 0 ? (
            <div className="conv-empty">Belum ada percakapan. Mulai dengan pesan pertamamu.</div>
          ) : (
            sorted.map((conv) => (
              <div
                key={conv.id}
                className={"conv-item" + (conv.id === activeId ? " active" : "")}
                tabIndex={0}
                role="button"
                onClick={() => switchConv(conv.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); switchConv(conv.id); } }}
              >
                <span className="conv-title" title={conv.title}>{conv.title}</span>
                <span className="conv-actions">
                  <button type="button" className="conv-action" title="Rename" aria-label="Rename percakapan" onClick={(e) => { e.stopPropagation(); setRenameTarget(conv); setRenameValue(conv.title); }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
                  </button>
                  <button type="button" className="conv-action" data-action="delete" title="Hapus" aria-label="Hapus percakapan" onClick={(e) => { e.stopPropagation(); setDeleteTarget(conv); }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <button type="button" className="nav-item" id="themeToggle" onClick={toggleTheme}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            Ganti Tema
          </button>
          <button type="button" className="nav-item" id="clearAllBtn" onClick={() => setClearAllOpen(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
            Hapus Semua Riwayat
          </button>
          <div className="account">
            <div className="avatar" aria-hidden="true"><BrandDots size="sm" /></div>
            <div className="account-info">
              <div className="account-name">Bilhatestudyright</div>
              <div className="account-status">Free AI workspace</div>
            </div>
          </div>
        </div>
      </aside>

      <div className={"overlay" + (sidebarOpen ? " show" : "")} id="overlay" aria-hidden="true" onClick={() => setSidebarOpen(false)} />

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-menu" id="menuBtn" aria-label="Buka menu" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
            <div className="model-wrap">
              <button type="button" className="model-trigger" id="modelTrigger" aria-haspopup="listbox" aria-expanded={modelMenuOpen} onClick={() => setModelMenuOpen(!modelMenuOpen)}>
                <span className="model-name" id="currentModel">{currentModel.name}</span>
                <svg className="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
              </button>
              <div className={"model-menu" + (modelMenuOpen ? " open" : "")} id="modelMenu" role="listbox" aria-label="Model selector">
                <input className="model-search" id="modelSearch" placeholder="Cari model AI (Gemini, DeepSeek, GPT, Claude)..." autoComplete="off" aria-label="Cari model" value={modelSearch} onChange={(e) => setModelSearch(e.target.value)} />
                <div id="modelOptions">
                  {filteredModels.some((m) => m.status === "available") && <div className="model-group-label">Gratis &amp; Tersedia</div>}
                  {filteredModels.filter((m) => m.status === "available").map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={m.id === model}
                      className={"model-option" + (m.id === model ? " selected" : "")}
                      onClick={() => pickModel(m.id, m.status)}
                    >
                      <span className="model-option-left">
                        <span style={{ fontWeight: 600 }}>{m.name}</span>
                        <span className="model-meta">{m.provider} · {m.desc}</span>
                      </span>
                      {m.id === model ? <span className="check">✓</span> : null}
                    </button>
                  ))}
                  {filteredModels.some((m) => m.status !== "available") && <div className="model-group-label">Segera Hadir (Coming Soon)</div>}
                  {filteredModels.filter((m) => m.status !== "available").map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={m.id === model}
                      className={"model-option" + (m.id === model ? " selected" : "") + " coming-soon"}
                      onClick={() => pickModel(m.id, m.status)}
                    >
                      <span className="model-option-left">
                        <span style={{ fontWeight: 600 }}>{m.name}</span>
                        <span className="model-meta">{m.provider} · {m.desc}</span>
                      </span>
                      <span className="soon-pill">Coming Soon</span>
                    </button>
                  ))}
                  {filteredModels.length === 0 && <div className="model-note">Model tidak ditemukan.</div>}
                </div>
                <div className="model-note">Model <strong>Gemini</strong> &amp; <strong>DeepSeek</strong> (gratis) aktif. Model lain berstatus <strong>Coming Soon</strong> dan siap dihubungkan via API Router.</div>
              </div>
            </div>
          </div>
          <div className="topbar-right">
            <button type="button" className="icon-btn desktop-only" id="topNewChat" title="Percakapan baru" aria-label="Percakapan baru" onClick={newChat}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            </button>
            <button type="button" className="icon-btn" id="topTheme" title="Ganti tema" aria-label="Ganti tema" onClick={toggleTheme}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            </button>
          </div>
        </header>

        <div className="content" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
          {children}
        </div>
      </main>

      {renameTarget && (
        <div className="modal show" role="dialog" aria-modal="true" aria-labelledby="renameTitle" onClick={() => setRenameTarget(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h3 id="renameTitle">Ubah Nama Percakapan</h3></div>
            <div className="modal-body">
              <input className="field" id="renameInput" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doRename()} autoFocus />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setRenameTarget(null)}>Batal</button>
              <button type="button" className="btn btn-primary" id="renameSave" onClick={doRename}>Simpan</button>
            </div>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="modal show" role="dialog" aria-modal="true" aria-labelledby="deleteTitle" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h3 id="deleteTitle">Hapus Percakapan?</h3></div>
            <div className="modal-body"><p>Percakapan “{deleteTarget.title}” akan dihapus permanen dari browser ini.</p></div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button type="button" className="btn btn-danger" id="deleteConfirm" onClick={doDelete}>Hapus</button>
            </div>
          </div>
        </div>
      )}
      {clearAllOpen && (
        <div className="modal show" role="dialog" aria-modal="true" aria-labelledby="clearAllTitle" onClick={() => setClearAllOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h3 id="clearAllTitle">Hapus Semua Riwayat?</h3></div>
            <div className="modal-body"><p>Seluruh percakapan di browser ini akan dihapus. Tindakan ini tidak dapat dibatalkan.</p></div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setClearAllOpen(false)}>Batal</button>
              <button type="button" className="btn btn-danger" id="clearAllConfirm" onClick={doClearAll}>Hapus Semua</button>
            </div>
          </div>
        </div>
      )}
      <div className={"toast" + (toastMsg ? " show" : "")} id="toast" role="status" aria-live="polite">{toastMsg}</div>
    </div>
  );
}
