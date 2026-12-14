// Shared accordion used by Usage / Docs / Status, mirroring the source
// buildAccordion + click-toggle behavior (acc / acc-head / acc-panel).
"use client";

import { useState } from "react";

export function Accordion({
  head,
  extraCls,
  defaultOpen = false,
  children,
  headExtra,
}: {
  head: React.ReactNode;
  extraCls?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  headExtra?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={"acc" + (extraCls ? " " + extraCls : "") + (open ? " open" : "")}>
      <button
        type="button"
        className="acc-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {head}
        {headExtra}
        <span className="acc-chev" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
        </span>
      </button>
      <div className="acc-panel">
        <div className="acc-inner">
          <div className="acc-body">{children}</div>
        </div>
      </div>
    </div>
  );
}
