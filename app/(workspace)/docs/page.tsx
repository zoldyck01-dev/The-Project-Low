"use client";

import { useMemo, useState } from "react";
import { DOCS_CATEGORIES, DOCS_TOPICS } from "@/lib/docs";
import { Accordion } from "@/components/Accordion";

export default function DocsPage() {
  const [filter, setFilter] = useState("all");
  const list = useMemo(
    () => DOCS_TOPICS.filter((t) => filter === "all" || t.cat === filter),
    [filter],
  );

  const pill = (f: string, label: string) => (
    <button type="button" className={"filter-pill" + (filter === f ? " active" : "")} data-filter={f} onClick={() => setFilter(f)}>
      {label}
    </button>
  );

  return (
    <section className="page active" id="pageDocs">
      <div className="page-inner">
        <h1>Dokumentasi Bilhatestudyright</h1>
        <p className="page-lead">Panduan ringkas untuk memahami fitur chat, pemilihan model, tingkat berpikir, hingga integrasi API dan privasi data. Ketuk topik untuk membaca penjelasan lengkapnya.</p>

        <div className="models-toolbar">
          <div className="filter-pills" id="docsFilterPills">
            {pill("all", "Semua Topik")}
            {pill("basics", "Dasar & Chat")}
            {pill("models", "Model & Berpikir")}
            {pill("api", "API & Privasi")}
          </div>
          <span className="docs-count" id="docsCount">{list.length} topik</span>
        </div>

        <div className="acc-list" id="docsList">
          {list.map((t, i) => (
            <Accordion
              key={t.title}
              extraCls="docs-item"
              head={
                <>
                  <span className="docs-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="acc-titles"><span className="acc-title">{t.title}</span><span className="acc-sub">{t.summary}</span></span>
                  <span className="docs-tag">{DOCS_CATEGORIES[t.cat]}</span>
                </>
              }
            >
              <p className="docs-body">{t.body}</p>
              <div className="docs-sub-label">Poin Penting</div>
              <ul className="docs-points">{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="docs-sub-label">Ringkasan Spesifikasi</div>
              <div className="kv-grid">
                {t.specs.map(([k, v]) => (
                  <div className="kv" key={k}><span className="kv-k">{k}</span><span className="kv-v">{v}</span></div>
                ))}
              </div>
            </Accordion>
          ))}
        </div>
      </div>
    </section>
  );
}
