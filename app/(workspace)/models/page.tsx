"use client";

import { useEffect, useMemo, useState } from "react";
import { AI_MODELS, MODEL_KEY } from "@/lib/data";

type Filter = "all" | "available" | "coming_soon";

export default function ModelsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("gemini-2.5-flash");
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    try {
      const m = localStorage.getItem(MODEL_KEY);
      if (m) setSelected(m);
      // Honor a model picked in the topbar menu (window bridge from Shell).
      const iv = setInterval(() => {
        const cur = (window as any).__bil?.model;
        if (cur) setSelected(cur);
      }, 800);
      return () => clearInterval(iv);
    } catch { /* ignore */ }
  }, []);

  const toast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2600);
  };

  const pick = (id: string, status: string) => {
    if (status !== "available") {
      toast("Model ini berstatus Coming Soon dan belum dapat dipilih.");
      return;
    }
    setSelected(id);
    try { localStorage.setItem(MODEL_KEY, id); } catch { /* ignore */ }
    const m = AI_MODELS.find((x) => x.id === id);
    if (m) toast("Model aktif: " + m.name + " (Gratis)");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AI_MODELS.filter((m) => {
      const matchFilter = filter === "all" || m.status === filter;
      const matchQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        m.desc.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [filter, query]);

  const providers = [...new Set(filtered.map((m) => m.provider))];

  const pill = (f: Filter, label: string) => (
    <button type="button" className={"filter-pill" + (filter === f ? " active" : "")} onClick={() => setFilter(f)}>
      {label}
    </button>
  );

  return (
    <section className="page active" id="pageModels">
      <div className="page-inner">
        <h1>Katalog Model AI</h1>
        <p className="page-lead">
          Saat ini <strong>Bilhatestudyright</strong> membuka akses gratis untuk model <strong>Gemini</strong> dan{" "}
          <strong>DeepSeek</strong>. Seluruh model AI populer lainnya sudah disiapkan dalam katalog dengan status{" "}
          <strong>Coming Soon</strong> dan akan terhubung otomatis melalui endpoint <strong>API Router</strong>.
        </p>

        <div className="models-toolbar">
          <div className="filter-pills" id="modelFilterPills">
            {pill("all", "Semua")}
            {pill("available", "Gratis & Tersedia")}
            {pill("coming_soon", "Coming Soon")}
          </div>
          <input
            className="models-search-inline"
            id="modelPageSearch"
            type="text"
            placeholder="Filter nama atau provider..."
            aria-label="Filter model"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div id="modelCards">
          {filtered.length === 0 && <div className="card">Tidak ada model yang cocok dengan filter tersebut.</div>}
          {providers.map((prov) => {
            const group = filtered.filter((m) => m.provider === prov);
            return (
              <div key={prov}>
                <div className="model-provider-head">
                  <span>{prov}</span>
                  <span>{group.length} model</span>
                </div>
                {group.map((m, idx) => {
                  const isSoon = m.status !== "available";
                  const isActive = m.id === selected;
                  let badgeText = "Coming Soon";
                  let badgeCls = "status-badge";
                  if (isActive) { badgeText = "Dipilih"; badgeCls = "status-badge active"; }
                  else if (!isSoon) { badgeText = "Gratis · Tersedia"; badgeCls = "status-badge ready"; }
                  return (
                    <div
                      key={m.id}
                      className={"card model-card " + (isSoon ? "is-soon" : "is-clickable")}
                      style={{ animationDelay: Math.min(idx * 0.05, 0.35) + "s" }}
                      onClick={() => pick(m.id, m.status)}
                    >
                      <div className="model-card-row">
                        <div>
                          <h3>{m.name}</h3>
                          <p>{m.desc}</p>
                          {m.tags.length > 0 && (
                            <div className="model-tags">
                              {m.tags.map((t) => <span className="model-tag" key={t}>{t}</span>)}
                            </div>
                          )}
                        </div>
                        <span className={badgeCls}>{badgeText}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className={"toast" + (toastMsg ? " show" : "")} role="status" aria-live="polite">{toastMsg}</div>
    </section>
  );
}
