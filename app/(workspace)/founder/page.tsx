"use client";

import { useEffect, useState } from "react";
import { FOUNDER_CONFIG } from "@/lib/data";
import { BrandDots } from "@/components/Shell";

function iconFor(kind: string) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'ig':
      return <svg {...common}><rect x='2' y='2' width='20' height='20' rx='5' /><path d='M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z' /><line x1='17.5' y1='6.5' x2='17.51' y2='6.5' /></svg>;
    case 'tt':
      return <svg {...common}><path d='M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5' /></svg>;
    case 'yt':
      return <svg {...common}><path d='M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z' /><polygon points='9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02' /></svg>;
    case 'x':
      return <svg width='17' height='17' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M4 4l11.733 16h4.267l-11.733 -16z' /><path d='M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772' /></svg>;
    case 'gh':
      return <svg {...common}><path d='M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22' /></svg>;
    default:
      return <svg {...common}><rect x='2' y='4' width='20' height='16' rx='2' /><path d='m22 7-10 6L2 7' /></svg>;
  }
}

export default function FounderPage() {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => {
      setSwitching(true);
      setTimeout(() => {
        setQuoteIdx((i) => (i + 1) % FOUNDER_CONFIG.quotes.length);
        setSwitching(false);
      }, 280);
    }, 4200);
    return () => clearInterval(iv);
  }, []);

  return (
    <section className="page active" id="pageAbout">
      <div className="page-inner">
        <h1>Founder &amp; Media Sosial</h1>
        <p className="page-lead">Mengenal pengembang di balik <strong>Bilhatestudyright</strong> serta saluran resmi untuk mengikuti pembaruan terbaru.</p>

        <div className="founder-hero">
          <div className="founder-avatar" id="founderAvatar" aria-hidden="true"><BrandDots size="lg" /></div>
          <div className="founder-meta">
            <div className="founder-role" id="founderRole">{FOUNDER_CONFIG.role}</div>
            <h2 className="founder-name" id="founderName">{FOUNDER_CONFIG.name}</h2>
            <p className="founder-bio" id="founderBio">{FOUNDER_CONFIG.bio}</p>
            <div className="founder-quote-bar">
              <span className="founder-quote-dot" aria-hidden="true" />
              <span className={"founder-quote-text" + (switching ? " is-switching" : "")} id="founderQuoteText">
                {FOUNDER_CONFIG.quotes[quoteIdx]}
              </span>
            </div>
          </div>
        </div>

        <div className="section-label">Akun Media Sosial Resmi</div>
        <div className="social-grid" id="socialGrid">
          {FOUNDER_CONFIG.socials.map((s) => (
            <a key={s.platform} className="social-card" href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="social-icon" aria-hidden="true">{iconFor(s.icon)}</span>
              <span className="social-meta">
                <span className="social-platform">{s.platform}</span>
                <span className="social-handle">{s.handle}</span>
              </span>
              <svg className="social-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="7 7 17 7 17 17" /></svg>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
