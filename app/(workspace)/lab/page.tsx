"use client";

import { useEffect, useRef, useState } from "react";
import { AI_MODELS, THINKING_LEVELS, ENDPOINT_KEY, escapeHTML } from "@/lib/data";

type LabTab = "request" | "response" | "worker";

const FLOW_CAPTIONS = [
  "Tahap 1: Browser mengemas pesan, pilihan model, dan tingkat berpikir menjadi payload JSON.",
  "Tahap 2: Backend Proxy menerima request dan menambahkan API Key rahasia dari server.",
  "Tahap 3: API Router meneruskan permintaan ke penyedia model AI yang Anda pilih.",
  "Tahap 4: Model AI (Gemini / DeepSeek) mengirim balasan kembali ke layar chat Anda.",
];

const NODES = [
  { tag: "01 · Klien", name: "Chat UI" },
  { tag: "02 · Server", name: "Backend Proxy" },
  { tag: "03 · Routing", name: "API Router" },
  { tag: "04 · AI Core", name: "Gemini / DeepSeek" },
];

function tabMeta(tab: LabTab) {
  if (tab === "response") {
    return {
      title: "Format Balasan dari Server (Response JSON)",
      desc: "Backend Anda cukup mengembalikan teks jawaban AI di dalam properti content. Website akan otomatis merapikan format markdown dan menampilkannya dengan animasi mengetik.",
      fields: [
        { k: "content", v: "Teks jawaban utama dari AI" },
        { k: "model", v: "ID model yang memproses" },
        { k: "usage", v: "Info jumlah token (opsional)" },
      ],
    };
  }
  if (tab === "worker") {
    return {
      title: "Contoh Server Proxy (Cloudflare Workers / Edge)",
      desc: "Kode singkat ini bertindak sebagai jembatan aman di server Anda. Kunci API disimpan di environment variable (env.ROUTER_API_KEY) agar tidak pernah bocor ke publik.",
      fields: [
        { k: "CORS", v: "Mengizinkan akses dari website" },
        { k: "ROUTER_API_KEY", v: "Kunci rahasia di sisi server" },
        { k: "Response.json", v: "Mengembalikan balasan ke chat" },
      ],
    };
  }
  return {
    title: "Data yang Dikirim dari Chat (Request JSON)",
    desc: "Setiap kali Anda menekan tombol kirim, Bilhatestudyright mengirimkan objek JSON terstruktur berikut ini melalui metode POST ke endpoint backend Anda.",
    fields: [
      { k: "model", v: "ID model AI yang dipilih" },
      { k: "reasoningEffort", v: "Level berpikir (low–max)" },
      { k: "messages", v: "Riwayat percakapan aktif" },
    ],
  };
}

function snippet(tab: LabTab, modelId: string, thinkingId: string, endpoint: string) {
  const m = AI_MODELS.find((x) => x.id === modelId) || AI_MODELS[0];
  const t = THINKING_LEVELS.find((x) => x.id === thinkingId) || THINKING_LEVELS[1];
  const ep = endpoint || "https://api.domainanda.com/api/chat";
  if (tab === "response") {
    return [
      "// Contoh balasan HTTP 200 OK dari backend Anda",
      "",
      "{",
      `  "content": "Halo! Ini balasan dari ${m.name} melalui API Router Bilhatestudyright.",`,
      "",
      `  "model": "${m.id}",`,
      "",
      '  "usage": {',
      '    "prompt_tokens": 42,',
      '    "completion_tokens": 18',
      "  }",
      "}",
    ].join("\n");
  }
  if (tab === "worker") {
    return [
      "// Backend Proxy Aman (Cloudflare Workers)",
      "export default {",
      "  async fetch(request, env) {",
      '    // 1. Izinkan preflight CORS dari browser',
      '    if (request.method === "OPTIONS") {',
      "      return new Response(null, {",
      "        headers: {",
      '          "Access-Control-Allow-Origin": "*",',
      '          "Access-Control-Allow-Headers": "Content-Type"',
      "        }",
      "      });",
      "    }",
      "",
      "    // 2. Baca payload JSON dari Bilhatestudyright",
      "    const { model, reasoningEffort, messages } = await request.json();",
      "",
      "    // 3. Teruskan ke API Router menggunakan kunci server",
      '    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {',
      '      method: "POST",',
      "      headers: {",
      '        "Content-Type": "application/json",',
      '        "Authorization": `Bearer ${env.ROUTER_API_KEY}`',
      "      },",
      "      body: JSON.stringify({",
      "        model,",
      "        messages,",
      "        reasoning: { effort: reasoningEffort }",
      "      })",
      "    });",
      "",
      "    // 4. Kirim balik teks jawaban ke frontend",
      "    const data = await upstream.json();",
      '    const content = data.choices?.[0]?.message?.content || "";',
      "",
      "    return Response.json(",
      "      { content },",
      '      { headers: { "Access-Control-Allow-Origin": "*" } }',
      "    );",
      "  }",
      "};",
    ].join("\n");
  }
  return [
    `// POST ${ep}`,
    "// Content-Type: application/json",
    "",
    "{",
    `  "model": "${m.id}",`,
    "",
    `  "reasoningEffort": "${t.id}",`,
    "",
    '  "messages": [',
    "    {",
    '      "role": "user",',
    '      "content": "Halo Bilhatestudyright, bantu jelaskan cara kerja API."',
    "    }",
    "  ]",
    "}",
  ].join("\n");
}

function highlight(raw: string, tab: LabTab): string {
  return raw
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//")) return '<span class="tok-com">' + escapeHTML(line) + "</span>";
      let html = escapeHTML(line);
      if (tab === "request" || tab === "response") {
        html = html.replace(/&quot;([^&]+)&quot;(?=\s*:)/g, '<span class="tok-key">&quot;$1&quot;</span>');
        html = html.replace(/:\s*&quot;([^&]*)&quot;/g, ': <span class="tok-str">&quot;$1&quot;</span>');
        html = html.replace(/:\s*(\d+)/g, ': <span class="tok-num">$1</span>');
      }
      return html;
    })
    .join("\n");
}

export default function LabPage() {
  const [tab, setTab] = useState<LabTab>("request");
  const [step, setStep] = useState(0);
  const [modelId, setModelId] = useState("gemini-2.5-flash");
  const [thinkingId, setThinkingId] = useState<string>("medium");
  const [endpoint, setEndpoint] = useState("");
  const [savedEndpoint, setSavedEndpoint] = useState("");
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const toast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2600);
  };

  useEffect(() => {
    try {
      const ep = localStorage.getItem(ENDPOINT_KEY) || "";
      setEndpoint(ep);
      setSavedEndpoint(ep);
    } catch { /* ignore */ }
    // Auto-advance the flow diagram like the source.
    timer.current = setInterval(() => setStep((s) => (s + 1) % 4), 2600);
    const sync = setInterval(() => {
      const b = (window as any).__bil;
      if (b?.model) setModelId(b.model);
      if (b?.thinking) setThinkingId(b.thinking);
    }, 800);
    return () => { if (timer.current) clearInterval(timer.current); clearInterval(sync); };
  }, []);

  const meta = tabMeta(tab);
  const code = snippet(tab, modelId, thinkingId, savedEndpoint);
  const modelName = (AI_MODELS.find((m) => m.id === modelId) || AI_MODELS[0]).name;
  const thinkLabel = (THINKING_LEVELS.find((t) => t.id === thinkingId) || THINKING_LEVELS[1]).label;
  const connected = savedEndpoint.trim().length > 0;

  const saveEndpoint = () => {
    const v = endpoint.trim();
    try {
      if (v) localStorage.setItem(ENDPOINT_KEY, v);
      else localStorage.removeItem(ENDPOINT_KEY);
    } catch { /* ignore */ }
    setSavedEndpoint(v);
    toast(v ? "Endpoint tersimpan. Chat akan memakai endpoint ini." : "Endpoint dihapus. Kembali ke mode lokal server.");
  };

  const resetEndpoint = () => {
    setEndpoint("");
    setSavedEndpoint("");
    try { localStorage.removeItem(ENDPOINT_KEY); } catch { /* ignore */ }
    toast("Endpoint direset ke mode lokal.");
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  };

  return (
    <section className="page active" id="pageLab">
      <div className="page-inner">
        <h1>API Lab &amp; Panduan Integrasi</h1>
        <p className="page-lead">
          Semua yang perlu Anda ketahui tentang cara kerja API di <strong>Bilhatestudyright</strong>—dirancang dengan alur
          yang jelas, aman, dan siap menghubungkan banyak model AI sekaligus.
        </p>

        <div className="lab-hero">
          <div className="lab-badge"><i /> Unified API Router · Live Flow</div>
          <h2>Satu Pintu untuk Semua Model AI</h2>
          <p>
            Saat Anda mengirim pesan, website ini tidak langsung memanggil kunci rahasia di browser. Pesan dikirim ke{" "}
            <strong>Backend Proxy</strong> milik Anda dalam format JSON yang rapi, lalu diteruskan ke <strong>API Router</strong>{" "}
            untuk memilih model seperti Gemini atau DeepSeek.
          </p>

          <div className="lab-flow-wrap" aria-label="Diagram alur kerja API">
            <div className="lab-flow" id="labFlow">
              {NODES.map((n, i) => (
                <div key={n.tag} style={{ display: "contents" }}>
                  {i > 0 && <div className="lab-link" aria-hidden="true" />}
                  <button
                    type="button"
                    className={"lab-node" + (step === i ? " is-active" : "")}
                    data-step={i}
                    onClick={() => setStep(i)}
                  >
                    <div className="lab-node-tag">{n.tag}</div>
                    <div className="lab-node-name">{n.name}</div>
                  </button>
                </div>
              ))}
            </div>
            <div className="lab-flow-caption">
              <span className="lab-flow-dot" aria-hidden="true" />
              <span className="lab-flow-text" id="labFlowCaption">{FLOW_CAPTIONS[step]}</span>
            </div>
          </div>
        </div>

        <div className="lab-grid">
          <div className="lab-stat">
            <div className="lab-stat-k">Format Komunikasi</div>
            <div className="lab-stat-v">REST JSON (POST)</div>
            <div className="lab-stat-d">Struktur ringkas dan standar agar mudah disambungkan ke berbagai layanan AI.</div>
          </div>
          <div className="lab-stat">
            <div className="lab-stat-k">Keamanan Kunci</div>
            <div className="lab-stat-v">100% di Server</div>
            <div className="lab-stat-d">API key disimpan di environment backend, tidak pernah terlihat di kode browser.</div>
          </div>
          <div className="lab-stat">
            <div className="lab-stat-k">Konfigurasi Aktif</div>
            <div className="lab-stat-v" id="labActiveSummary">{modelName} · {thinkLabel}</div>
            <div className="lab-stat-d">Otomatis mengikuti model dan level berpikir yang sedang Anda pilih di chat.</div>
          </div>
        </div>

        <div className="section-label">Cara Menghubungkan dalam 3 Langkah</div>
        <div className="lab-steps">
          <div className="lab-step">
            <div className="lab-step-num">1</div>
            <div className="lab-step-body">
              <h3>Siapkan Penyedia atau API Router</h3>
              <p>Buat akun di layanan router seperti <strong>OpenRouter</strong>, atau gunakan langsung kunci API gratis dari <strong>Google AI Studio (Gemini)</strong> dan <strong>DeepSeek</strong>.</p>
            </div>
          </div>
          <div className="lab-step">
            <div className="lab-step-num">2</div>
            <div className="lab-step-body">
              <h3>Pasang Backend Proxy Ringan</h3>
              <p>Jalankan satu fungsi serverless di <strong>Cloudflare Workers</strong>, <strong>Vercel</strong>, atau <strong>Node.js</strong> untuk menerima permintaan dari website ini dan menyisipkan kunci API secara aman di sisi server.</p>
            </div>
          </div>
          <div className="lab-step">
            <div className="lab-step-num">3</div>
            <div className="lab-step-body">
              <h3>Masukkan Alamat Endpoint</h3>
              <p>Tempelkan URL backend Anda pada kolom konfigurasi di bagian bawah halaman ini untuk langsung mengaktifkan balasan AI.</p>
              <div className="lab-step-example">
                <span className="lab-step-example-k">Contoh</span>
                <code className="code-chip">https://api.domainanda.com/api/chat</code>
              </div>
            </div>
          </div>
        </div>

        <div className="section-label">Struktur Data &amp; Contoh Kode</div>
        <div className="lab-code-card">
          <div className="lab-code-head">
            <div className="lab-tabs" id="labTabs">
              <button type="button" className={"lab-tab" + (tab === "request" ? " active" : "")} data-tab="request" onClick={() => setTab("request")}>1. Request JSON</button>
              <button type="button" className={"lab-tab" + (tab === "response" ? " active" : "")} data-tab="response" onClick={() => setTab("response")}>2. Response JSON</button>
              <button type="button" className={"lab-tab" + (tab === "worker" ? " active" : "")} data-tab="worker" onClick={() => setTab("worker")}>3. Kode Backend</button>
            </div>
            <button className="lab-copy-btn" id="labCopyBtn" type="button" onClick={copyCode}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
              {copied ? "Tersalin!" : "Salin"}
            </button>
          </div>
          <div className="lab-code-explain" id="labCodeExplain">
            <div className="lab-code-explain-title" id="labExplainTitle">{meta.title}</div>
            <p className="lab-code-explain-desc" id="labExplainDesc">{meta.desc}</p>
            <div className="lab-field-list" id="labFieldList">
              {meta.fields.map((f) => (
                <div className="lab-field" key={f.k}><code>{f.k}</code><span>{f.v}</span></div>
              ))}
            </div>
          </div>
          <pre className="lab-code-pre" id="labCodePre"><code id="labCodeBlock" dangerouslySetInnerHTML={{ __html: highlight(code, tab) }} /></pre>
        </div>

        <div className="section-label">Konfigurasi Endpoint Backend</div>
        <div className="lab-endpoint-card" id="labEndpointCard" data-state={connected ? "connected" : "local"}>
          <div className="lab-endpoint-head">
            <span className="lab-endpoint-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="8" rx="2" /><rect x="2" y="13" width="20" height="8" rx="2" /><line x1="6" y1="7" x2="6.01" y2="7" /><line x1="6" y1="17" x2="6.01" y2="17" /></svg>
            </span>
            <div className="lab-endpoint-titles">
              <h3>Hubungkan Endpoint Router Anda</h3>
              <p>Masukkan URL backend proxy milik Anda untuk langsung menguji percakapan AI dari browser ini. Pengaturan tersimpan secara lokal di perangkat Anda. Kosongkan untuk memakai gateway server bawaan <code>/api/chat</code>.</p>
            </div>
            <span className="ep-badge" id="labEndpointBadge" role="status"><i aria-hidden="true" /><span id="labEndpointBadgeText">{connected ? "Terhubung" : "Mode Lokal"}</span></span>
          </div>

          <label className="lab-endpoint-label" htmlFor="labEndpointInput">URL Endpoint Backend</label>
          <div className="lab-endpoint-row">
            <div className="lab-endpoint-input">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
              <input className="field" id="labEndpointInput" type="url" inputMode="url" spellCheck={false} placeholder="https://api.domainanda.com/api/chat" autoComplete="off" aria-label="URL Endpoint Backend" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
            </div>
            <div className="lab-endpoint-actions">
              <button className="btn btn-primary" id="labEndpointSave" type="button" onClick={saveEndpoint}>Simpan</button>
              <button className="btn btn-secondary" id="labEndpointReset" type="button" onClick={resetEndpoint}>Reset</button>
            </div>
          </div>
          <div className="lab-endpoint-status" id="labEndpointStatus">
            <span className="ep-status-k">Status:</span>
            <span>{connected ? `Terhubung ke ${savedEndpoint} — pesan chat dikirim ke endpoint ini.` : "Belum terhubung — balasan berjalan melalui gateway server (/api/chat)); tanpa AI_API_KEY server menampilkan pesan konfigurasi."}</span>
          </div>
        </div>
      </div>
      <div className={"toast" + (toastMsg ? " show" : "")} role="status" aria-live="polite">{toastMsg}</div>
    </section>
  );
}
