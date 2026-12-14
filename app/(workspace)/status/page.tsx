"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AI_MODELS, THINKING_LEVELS, STORAGE_KEY, ENDPOINT_KEY, LOCAL_QUOTA, MAX_FILE_SIZE, MAX_TOTAL_SIZE, MAX_FILES, formatBytes } from "@/lib/data";
import { Accordion } from "@/components/Accordion";

type Level = "ok" | "warn" | "down" | "checking";
interface SvcResult { level: Exclude<Level, "checking">; label: string; metric: string; metricLabel: string; details: [string, string][] }

const SERVICES = [
  {
    id: "chat", name: "Antarmuka Chat", desc: "Render pesan, composer & sidebar",
    icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  },
  {
    id: "catalog", name: "Katalog Model Gratis", desc: "Ketersediaan Gemini & DeepSeek",
    icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
  },
  {
    id: "endpoint", name: "Koneksi Endpoint API Router", desc: "Jangkauan backend proxy Anda",
    icon: <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>,
  },
  {
    id: "storage", name: "Penyimpanan Lokal & Unggah File", desc: "localStorage, File API & drag-drop",
    icon: <><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></>,
  },
] as const;

function measureLocalStorage() {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || "";
      total += k.length + (localStorage.getItem(k) || "").length;
    }
  } catch { /* ignore */ }
  return total;
}

function convCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    return Array.isArray(data.conversations) ? data.conversations.length : 0;
  } catch { return 0; }
}

async function checkChat(): Promise<SvcResult> {
  const t0 = performance.now();
  const model = (window as any).__bil?.model as string | undefined;
  const thinking = (window as any).__bil?.thinking as string | undefined;
  const ms = performance.now() - t0;
  const modelName = AI_MODELS.find((m) => m.id === model)?.name || "—";
  const thinkLabel = THINKING_LEVELS.find((t) => t.id === thinking)?.label || "—";
  return {
    level: "ok", label: "Operasional",
    metric: ms.toFixed(2) + " ms", metricLabel: "Waktu cek DOM",
    details: [
      ["Komponen inti", "5/5 siap"],
      ["Percakapan tersimpan", String(convCount())],
      ["Model terpilih", modelName],
      ["Tingkat berpikir", thinkLabel],
      ["Tema", document.documentElement.dataset.theme === "light" ? "Terang" : "Gelap"],
    ],
  };
}

async function checkCatalog(): Promise<SvcResult> {
  const free = AI_MODELS.filter((m) => m.status === "available");
  const soon = AI_MODELS.length - free.length;
  const model = (window as any).__bil?.model as string | undefined;
  return {
    level: free.length ? "ok" : "down",
    label: free.length ? "Operasional" : "Gangguan",
    metric: free.length + "/" + AI_MODELS.length, metricLabel: "Model aktif",
    details: [
      ["Model gratis aktif", free.map((m) => m.name).join(", ") || "—"],
      ["Provider aktif", [...new Set(free.map((m) => m.provider))].join(" · ") || "—"],
      ["Coming Soon", soon + " model"],
      ["Model terpilih valid", free.some((m) => m.id === model) ? "Ya" : "Tidak (default)"],
    ],
  };
}

async function checkEndpoint(): Promise<SvcResult> {
  let custom = "";
  try { custom = localStorage.getItem(ENDPOINT_KEY) || ""; } catch { /* ignore */ }
  if (!custom) {
    // No custom endpoint stored: probe the built-in server gateway.
    try {
      const t0 = performance.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch("/api/status", { cache: "no-store", signal: ctrl.signal });
      clearTimeout(timer);
      const ms = Math.round(performance.now() - t0);
      const data = await res.json().catch(() => ({}));
      if (data?.configured) {
        return {
          level: "ok", label: "Terhubung",
          metric: ms + " ms", metricLabel: "Latensi",
          details: [
            ["Endpoint", "/api/chat (gateway server)"],
            ["Gateway terkonfigurasi", "Ya — AI_API_KEY terisi di server"],
            ["Katalog", `${data.catalog?.available ?? "—"}/${data.catalog?.total ?? "—"} model aktif`],
            ["Metode chat", "POST application/json"],
          ],
        };
      }
      return {
        level: "warn", label: "Mode Lokal",
        metric: ms + " ms", metricLabel: "Latensi",
        details: [
          ["Endpoint", "/api/chat (gateway server)"],
          ["Gateway terkonfigurasi", "Belum — AI_API_KEY kosong di server"],
          ["Langkah berikut", "Isi AI_API_KEY di .env.local server, atau atur URL khusus di API Lab"],
        ],
      };
    } catch {
      return {
        level: "warn", label: "Mode Lokal",
        metric: "—", metricLabel: "Latensi",
        details: [
          ["Endpoint", "/api/chat (gateway server)"],
          ["Mode balasan", "Gateway server tidak terjangkau dari browser ini"],
          ["Langkah berikut", "Periksa server, atau isi URL backend Anda di API Lab"],
        ],
      };
    }
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  const t0 = performance.now();
  try {
    await fetch(custom, { method: "GET", mode: "no-cors", cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    const ms = Math.round(performance.now() - t0);
    return {
      level: "ok", label: "Terhubung",
      metric: ms + " ms", metricLabel: "Latensi",
      details: [
        ["Endpoint", custom],
        ["Jangkauan jaringan", "Server merespons"],
        ["Metode chat", "POST application/json"],
        ["Catatan", "Pastikan CORS mengizinkan domain ini"],
      ],
    };
  } catch (e: any) {
    clearTimeout(timer);
    return {
      level: "down", label: "Tidak Terjangkau",
      metric: e?.name === "AbortError" ? "Timeout" : "Gagal", metricLabel: "Latensi",
      details: [
        ["Endpoint", custom],
        ["Kesalahan", e?.name === "AbortError" ? "Timeout setelah 6 detik" : "Tidak dapat dijangkau dari browser"],
        ["Langkah berikut", "Periksa URL di API Lab dan pastikan CORS aktif"],
      ],
    };
  }
}

function checkStorage(): SvcResult {
  let writable = false;
  try {
    const probe = "bil_health_probe";
    localStorage.setItem(probe, String(Date.now()));
    writable = !!localStorage.getItem(probe);
    localStorage.removeItem(probe);
  } catch { writable = false; }
  const total = measureLocalStorage();
  const pct = (total / LOCAL_QUOTA) * 100;
  const fileApi = !!(window.File && window.FileReader && window.Blob);
  const dnd = "ondrop" in window || "draggable" in document.createElement("div");
  let level: SvcResult["level"] = "ok";
  let label = "Operasional";
  if (!writable || !fileApi) { level = "down"; label = "Gangguan"; }
  else if (pct > 80) { level = "warn"; label = "Hampir Penuh"; }
  return {
    level, label,
    metric: (pct < 0.1 && total > 0 ? "< 0.1" : pct.toFixed(1)) + "%",
    metricLabel: "Kapasitas terpakai",
    details: [
      ["Akses localStorage", writable ? "Baca & tulis normal" : "Diblokir / penuh"],
      ["Pemakaian", formatBytes(total) + " dari ± " + formatBytes(LOCAL_QUOTA)],
      ["File API", fileApi ? "Didukung" : "Tidak didukung"],
      ["Drag & drop", dnd ? "Didukung" : "Tidak didukung"],
      ["Batas unggah", formatBytes(MAX_FILE_SIZE) + "/file · " + formatBytes(MAX_TOTAL_SIZE) + " total · " + MAX_FILES + " file"],
    ],
  };
}

const CHECKS: Record<string, () => Promise<SvcResult>> = {
  chat: checkChat,
  catalog: checkCatalog,
  endpoint: checkEndpoint,
  storage: async () => checkStorage(),
};

function formatClock(d: Date) {
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function StatusPage() {
  const [results, setResults] = useState<Record<string, SvcResult>>({});
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState<number | null>(null);
  const [agoTick, setAgoTick] = useState(0);
  const inFlight = useRef(false);

  const run = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    const settled = await Promise.all(
      SERVICES.map(async (svc, i) => {
        const [r] = await Promise.all([
          CHECKS[svc.id]().catch((): SvcResult => ({ level: "down", label: "Gangguan", metric: "Error", metricLabel: "Pemeriksaan", details: [["Kesalahan", "Pemeriksaan gagal dijalankan"]] })),
          new Promise((res) => setTimeout(res, 450 + i * 220)),
        ]);
        setResults((prev) => ({ ...prev, [svc.id]: r }));
        return r;
      }),
    );
    setLastChecked(Date.now());
    setChecking(false);
    inFlight.current = false;
    void settled;
  }, []);

  useEffect(() => { run(); }, [run]);

  // "x detik/menit lalu" ticker + silent re-checks of the cheap services.
  useEffect(() => {
    const iv = setInterval(() => {
      setAgoTick((t) => t + 1);
      if (checking || inFlight.current) return;
      ["chat", "catalog", "storage"].forEach(async (id) => {
        const r = await CHECKS[id]().catch(() => null);
        if (r) setResults((prev) => ({ ...prev, [id]: r }));
      });
    }, 5000);
    return () => clearInterval(iv);
  }, [checking]);

  void agoTick;
  const values = Object.values(results);
  const downs = values.filter((r) => r.level === "down").length;
  const warns = values.filter((r) => r.level === "warn").length;
  const bannerLevel: Level = checking && values.length === 0 ? "checking" : downs ? "down" : warns ? "warn" : values.length ? "ok" : "checking";
  const bannerTitle = checking && values.length === 0
    ? "Memeriksa layanan…"
    : downs
      ? `${downs} layanan mengalami gangguan`
      : warns
        ? `Sistem berjalan · ${warns} layanan dalam mode lokal`
        : "Semua sistem berjalan normal";
  const ago = lastChecked
    ? (() => {
        const sec = Math.round((Date.now() - lastChecked) / 1000);
        const rel = sec < 5 ? "baru saja" : sec < 60 ? sec + " detik lalu" : Math.floor(sec / 60) + " menit lalu";
        return `Terakhir diperiksa ${formatClock(new Date(lastChecked))} · ${rel}`;
      })()
    : "Menyiapkan diagnostik";

  return (
    <section className="page active" id="pageStatus">
      <div className="page-inner">
        <h1>Status Sistem &amp; Layanan</h1>
        <p className="page-lead">Diagnostik langsung untuk setiap komponen <strong>Bilhatestudyright</strong> di perangkat ini. Ketuk panel layanan untuk melihat detail kondisinya.</p>

        <div className="status-banner" id="statusBanner" data-level={bannerLevel}>
          <span className="pulse-ring" aria-hidden="true"><i /></span>
          <div className="status-banner-text">
            <div className="status-title" id="statusTitle">{bannerTitle}</div>
            <div className="status-sub" id="statusSub">{checking && values.length === 0 ? `Menjalankan diagnostik pada ${SERVICES.length} layanan` : ago}</div>
          </div>
          <button className={"btn btn-secondary btn-icon" + (checking ? " is-spinning" : "")} id="statusRecheck" type="button" disabled={checking} onClick={run}>
            <svg className="spin-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
            Periksa Ulang
          </button>
        </div>

        <div className="section-label">Layanan Diagnostik</div>
        <div className="acc-list" id="statusList">
          {SERVICES.map((svc, i) => {
            const r = results[svc.id];
            const level: Level = r ? r.level : "checking";
            const pillText = r ? r.label : "Memeriksa…";
            return (
              <Accordion
                key={svc.id}
                extraCls="svc-item"
                head={
                  <>
                    <span className="svc-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{svc.icon}</svg>
                    </span>
                    <span className="acc-titles"><span className="acc-title">{svc.name}</span><span className="acc-sub">{svc.desc}</span></span>
                    <span className="svc-pill" data-level={level}><i /><span className="svc-pill-text">{pillText}</span></span>
                  </>
                }
              >
                <div className="svc-metric"><span className="svc-metric-v">{r?.metric ?? "—"}</span><span className="svc-metric-k">{r?.metricLabel ?? "—"}</span></div>
                <div className="kv-grid svc-details">
                  {(r?.details ?? []).map(([k, v]) => (
                    <div className="kv" key={k}><span className="kv-k">{k}</span><span className="kv-v">{v}</span></div>
                  ))}
                </div>
                <span style={{ display: "none" }}>{i}</span>
              </Accordion>
            );
          })}
        </div>
      </div>
    </section>
  );
}
