// Server-side reasoning-effort whitelist. Pattern follows LarpWebApp
// lib/profile.ts: `off` omits reasoning_effort upstream entirely; every
// other whitelisted level is forwarded verbatim. The source UI offers
// low/medium/high/max — `max` normalizes to xhigh here, and off/xhigh are
// accepted from API clients. Unknown values fall back to the default.

export const THINKING_WHITELIST = ["off", "low", "medium", "high", "xhigh"] as const;
export type ThinkingLevel = (typeof THINKING_WHITELIST)[number];

export const DEFAULT_THINKING_LEVEL: ThinkingLevel = "medium";

export function resolveThinkingLevel(raw: unknown): ThinkingLevel {
  if (raw === "max") return "xhigh";
  if (typeof raw === "string" && (THINKING_WHITELIST as readonly string[]).includes(raw)) {
    return raw as ThinkingLevel;
  }
  return DEFAULT_THINKING_LEVEL;
}

/** reasoning_effort value to send upstream, or undefined to omit the field. */
export function toReasoningEffort(level: ThinkingLevel): string | undefined {
  return level === "off" ? undefined : level;
}
