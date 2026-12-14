"use client";

import { useMemo, useState } from "react";
import { AI_MODELS } from "@/lib/data";
import { useWorkspace } from "@/components/WorkspaceContext";

type Filter = "all" | "available" | "coming_soon";

export default function ModelsPage() {
  const { model: selected, pickModel } = useWorkspace();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const pick = (id: string, status: string) => {
    const m = AI_MODELS.find((x) => x.id === id);
    pickModel(id, status, m ? `Model aktif: ${m.name} (Gratis)` : undefined);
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
    </section>
  );
}
