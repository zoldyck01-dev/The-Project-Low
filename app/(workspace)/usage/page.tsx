"use client";

import { useEffect, useMemo, useState } from "react";
import { STORAGE_KEY, LOCAL_QUOTA, formatBytes } from "@/lib/data";
import { Accordion } from "@/components/Accordion";

interface Msg { role: string; content?: string; attachments?: { size?: number; name?: string; type?: string; previewUrl?: string | null }[] }
interface Conv { id: string; title: string; messages?: Msg[]; updatedAt?: number }

function measureLocalStorage() {
  let chats = 0, prefs = 0, other = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || "";
      const v = localStorage.getItem(k) || "";
      const size = k.length + v.length;
      if (k === STORAGE_KEY) chats += size;
      else if (k.startsWith("bil_")) prefs += size;
      else other += size;
    }
  } catch { /* ignore */ }
  return { chats, prefs, other, total: chats + prefs + other };
}

export default function UsagePage() {
  const [conversations, setConversations] = useState<Conv[]>([]);
  const [storage, setStorage] = useState({ chats: 0, prefs: 0, other: 0, total: 0 });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      setConversations(Array.isArray(data.conversations) ? data.conversations : []);
    } catch { setConversations([]); }
    setStorage(measureLocalStorage());
  }, [tick]);

  const u = useMemo(() => {
    const r = { convs: conversations.length, msgs: 0, user: 0, ai: 0, chars: 0, att: 0, attBytes: 0, img: 0, perConv: [] as { title: string; count: number }[] };
    conversations.forEach((c) => {
      const list = c.messages || [];
      r.perConv.push({ title: c.title || "Percakapan", count: list.length });
      list.forEach((m) => {
        r.msgs++;
        if (m.role === "user") r.user++; else r.ai++;
        r.chars += (m.content || "").length;
        (m.attachments || []).forEach((a) => {
          r.att++;
          r.attBytes += a.size || 0;
          if (a.previewUrl || (a.type || "").startsWith("image/")) r.img++;
        });
      });
    });
    return r;
  }, [conversations]);

  const tokens = Math.round(u.chars / 4);
  const pct = (storage.total / LOCAL_QUOTA) * 100;
  const pctText = pct < 0.1 && storage.total > 0 ? "< 0.1" : pct.toFixed(pct < 10 ? 1 : 0);
  const userPct = u.msgs ? (u.user / u.msgs) * 100 : 0;
  const aiPct = u.msgs ? (u.ai / u.msgs) * 100 : 0;
  const ranked = u.perConv.filter((c) => c.count > 0).sort((a, b) => b.count - a.count).slice(0, 5);
  const maxCount = ranked[0]?.count || 1;

  const bar = (v: number, minVisible = 0) => {
    const clamped = Math.max(0, Math.min(100, v));
    return clamped > 0 && minVisible ? Math.max(clamped, minVisible) : clamped;
  };

  const faqs = [
    {
      title: "Dari mana data Usage berasal?",
      sub: "Riwayat lokal di localStorage browser",
      body: <><p className="docs-body">Seluruh statistik dihitung ulang setiap kali halaman ini dibuka dari data percakapan yang tersimpan di perangkat Anda. Tidak ada data yang dikirim ke server untuk menghasilkan angka ini.</p><div className="kv-grid"><div className="kv"><span className="kv-k">Sumber</span><span className="kv-v">bil_conversations_v2</span></div><div className="kv"><span className="kv-k">Pembaruan</span><span className="kv-v">Saat dibuka / tombol Perbarui</span></div></div></>,
    },
    {
      title: "Bagaimana token diestimasi?",
      sub: "Pendekatan ± 4 karakter per token",
      body: <><p className="docs-body">Jumlah karakter dari seluruh pesan (Anda dan AI) dibagi empat. Ini adalah perkiraan umum; jumlah token sebenarnya bergantung pada tokenizer masing-masing model.</p><ul className="docs-points"><li>Bahasa Indonesia cenderung memakai sedikit lebih banyak token daripada bahasa Inggris.</li><li>Lampiran tidak dihitung sebagai token di estimasi ini.</li></ul></>,
    },
    {
      title: "Apa arti kapasitas penyimpanan lokal?",
      sub: "Perbandingan pemakaian dengan kuota ± 5 MB",
      body: <><p className="docs-body">Sebagian besar browser membatasi localStorage sekitar 5 MB per situs. Jika mendekati penuh, hapus percakapan lama agar riwayat baru tetap dapat disimpan.</p><div className="kv-grid"><div className="kv"><span className="kv-k">Kuota estimasi</span><span className="kv-v">± 5 MB</span></div><div className="kv"><span className="kv-k">Peringatan</span><span className="kv-v">Di atas 80% (halaman Status)</span></div></div></>,
    },
    {
      title: "Bagaimana lampiran dihitung?",
      sub: "Jumlah file, gambar, dan total ukuran",
      body: <><p className="docs-body">Setiap lampiran pada pesan Anda dihitung satu kali, termasuk gambar pratinjau. Ukuran yang ditampilkan adalah ukuran asli file sebelum kompresi gambar di perangkat.</p><div className="kv-grid"><div className="kv"><span className="kv-k">Gambar</span><span className="kv-v">{u.img} file</span></div><div className="kv"><span className="kv-k">Total ukuran asli</span><span className="kv-v">{formatBytes(u.attBytes)}</span></div></div></>,
    },
  ];

  return (
    <section className="page active" id="pageUsage">
      <div className="page-inner">
        <div className="page-head-row">
          <div>
            <h1>Usage &amp; Aktivitas Lokal</h1>
            <p className="page-lead">Ringkasan penggunaan <strong>Bilhatestudyright</strong> di perangkat ini. Semua angka dihitung langsung dari riwayat yang tersimpan di browser Anda.</p>
          </div>
          <button className="btn btn-secondary btn-icon" id="usageRefresh" type="button" onClick={() => setTick(tick + 1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
            Perbarui
          </button>
        </div>

        <div className="metric-grid">
          <div className="metric-card">
            <div className="metric-top"><span className="metric-k">Percakapan</span><span className="metric-ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg></span></div>
            <div className="metric-v" id="usageConvs">{u.convs.toLocaleString("id-ID")}</div>
            <div className="metric-d" id="usageConvsSub">{u.convs ? "Tersimpan di browser ini" : "Belum ada percakapan"}</div>
          </div>
          <div className="metric-card">
            <div className="metric-top"><span className="metric-k">Total Pesan</span><span className="metric-ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="17" y1="10" x2="3" y2="10" /><line x1="21" y1="6" x2="3" y2="6" /><line x1="21" y1="14" x2="3" y2="14" /><line x1="17" y1="18" x2="3" y2="18" /></svg></span></div>
            <div className="metric-v" id="usageMsgs">{u.msgs.toLocaleString("id-ID")}</div>
            <div className="metric-d" id="usageMsgsSub">{u.user} Anda · {u.ai} AI</div>
          </div>
          <div className="metric-card">
            <div className="metric-top"><span className="metric-k">Estimasi Token</span><span className="metric-ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg></span></div>
            <div className="metric-v" id="usageTokens">{tokens.toLocaleString("id-ID")}</div>
            <div className="metric-d" id="usageTokensSub">≈ {u.chars.toLocaleString("id-ID")} karakter ÷ 4</div>
          </div>
          <div className="metric-card">
            <div className="metric-top"><span className="metric-k">Lampiran</span><span className="metric-ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg></span></div>
            <div className="metric-v" id="usageAtt">{u.att.toLocaleString("id-ID")}</div>
            <div className="metric-d" id="usageAttSub">{u.att ? `${u.img} gambar · ${formatBytes(u.attBytes)}` : "Belum ada lampiran"}</div>
          </div>
        </div>

        <div className="section-label">Grafik Penggunaan</div>
        <div className="chart-grid">
          <div className="chart-card">
            <div className="chart-head">
              <div>
                <div className="chart-title">Kapasitas Penyimpanan Lokal</div>
                <div className="chart-sub" id="usageStorageText">{formatBytes(storage.total)} dari ± {formatBytes(LOCAL_QUOTA)}</div>
              </div>
              <div className="chart-big" id="usageStoragePct">{pctText}%</div>
            </div>
            <div className="usage-track stacked">
              <div className="usage-fill" id="usageBarChats" style={{ width: bar((storage.chats / LOCAL_QUOTA) * 100, 2) + "%" }} />
              <div className="usage-fill alt" id="usageBarPrefs" style={{ width: bar(((storage.prefs + storage.other) / LOCAL_QUOTA) * 100, 1.2) + "%" }} />
            </div>
            <div className="usage-legend">
              <div className="leg"><i className="sw" /><span>Riwayat chat</span><b id="usageLegChats">{formatBytes(storage.chats)}</b></div>
              <div className="leg"><i className="sw alt" /><span>Preferensi &amp; lainnya</span><b id="usageLegPrefs">{formatBytes(storage.prefs + storage.other)}</b></div>
              <div className="leg"><i className="sw empty" /><span>Sisa ruang</span><b id="usageLegFree">{formatBytes(Math.max(0, LOCAL_QUOTA - storage.total))}</b></div>
            </div>
          </div>

          <div className="chart-card">
            <div className="chart-head">
              <div>
                <div className="chart-title">Proporsi Chat</div>
                <div className="chart-sub">Pesan Anda dibanding balasan AI</div>
              </div>
            </div>
            <div className="usage-track stacked">
              <div className="usage-fill" id="usageBarUser" style={{ width: bar(userPct) + "%" }} />
              <div className="usage-fill alt" id="usageBarAi" style={{ width: bar(aiPct) + "%" }} />
            </div>
            <div className="usage-legend two">
              <div className="leg"><i className="sw" /><span>Anda</span><b id="usageLegUser">{u.user} ({Math.round(userPct)}%)</b></div>
              <div className="leg"><i className="sw alt" /><span>AI</span><b id="usageLegAi">{u.ai} ({Math.round(aiPct)}%)</b></div>
            </div>
            <div className="usage-top-label">Percakapan Teraktif</div>
            <div className="usage-top-list" id="usageTopList">
              {ranked.length === 0 ? (
                <div className="usage-empty">Mulai percakapan untuk melihat proporsi aktivitas chat di sini.</div>
              ) : (
                ranked.map((c, i) => (
                  <div className="usage-top-row" key={i} style={{ animationDelay: i * 0.05 + "s" }}>
                    <div className="usage-top-head">
                      <span className="usage-top-title">{c.title}</span>
                      <span className="usage-top-count">{c.count} pesan</span>
                    </div>
                    <div className="usage-track sm"><div className="usage-fill" style={{ width: (c.count / maxCount) * 100 + "%" }} /></div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="section-label">Cara Angka Ini Dihitung</div>
        <div className="acc-list">
          {faqs.map((f, i) => (
            <Accordion
              key={f.title}
              head={
                <>
                  <span className="docs-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="acc-titles"><span className="acc-title">{f.title}</span><span className="acc-sub">{f.sub}</span></span>
                </>
              }
            >
              {f.body}
            </Accordion>
          ))}
        </div>
      </div>
    </section>
  );
}
