// Server-side AI gateway for Bilhatestudyright. Runs ONLY in route handlers;
// the API key never reaches the browser. Pattern follows LarpWebApp lib/ai.ts:
// env-configured model first, bare-id + known-good spares after, stream:false,
// one retry at 2x tokens when a reasoning model runs out mid-think.

import { resolveThinkingLevel, toReasoningEffort, type ThinkingLevel } from "./thinking";

const AI_BASE = (process.env.AI_API_BASE || "https://israel.us.ci/v1").replace(/\/+$/, "");
const AI_KEY = process.env.AI_API_KEY || "";
const AI_MODEL = (process.env.AI_MODEL || "claude-fable-5.2").trim();
const AI_VISION_MODEL = (process.env.AI_VISION_MODEL || "").trim();

const MODEL_CHAIN: string[] = [
  ...new Set(
    [AI_MODEL, AI_MODEL.includes("/") ? AI_MODEL.slice(AI_MODEL.indexOf("/") + 1) : "", "claude-fable-5.2"].filter(Boolean),
  ),
];

export const AI_BUSY_ERROR =
  "Maaf, layanan AI sedang sibuk atau tidak terjangkau. Silakan coba lagi dalam beberapa saat.";

export const AI_NOT_CONFIGURED =
  "Layanan AI belum dikonfigurasi di server (variabel AI_API_KEY belum diisi). Isi .env.local lalu restart server.";

export function isAiConfigured(): boolean {
  return AI_KEY.length > 0;
}

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };
export type ChatContent = string | ChatContentPart[];

export interface GatewayMessage {
  role: "system" | "user" | "assistant";
  content: ChatContent;
}

function extractReplyText(data: any): { content: string; reasoning: string; finishReason: string } {
  const choice = data?.choices?.[0];
  const msg = choice?.message ?? {};
  const rawContent = msg.content ?? data?.content ?? "";
  const content =
    typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((p: any) => (typeof p === "string" ? p : p?.text || "")).join("")
        : "";
  const reasoning = String(msg.reasoning_content || msg.reasoning || "");
  return { content, reasoning, finishReason: String(choice?.finish_reason || "") };
}

export interface CallResult {
  text: string;
  /** True only when image content was really sent to the model that answered. */
  imageDelivered: boolean;
}

export async function callChat(
  messages: GatewayMessage[],
  opts?: { thinkingLevel?: ThinkingLevel; hasImages?: boolean },
): Promise<CallResult> {
  if (!isAiConfigured()) throw new Error(AI_NOT_CONFIGURED);
  const level = resolveThinkingLevel(opts?.thinkingLevel);
  const reasoningEffort = toReasoningEffort(level);
  const timeoutMs = 60_000;
  const maxTokens = 4000;

  // Vision model (when configured) is tried first for image turns; after a
  // rejection we retry the whole chain with plain-text content so we never
  // claim the model saw an image it never received.
  const chains: { models: string[]; useImages: boolean }[] = [];
  if (opts?.hasImages && AI_VISION_MODEL) {
    chains.push({ models: [...new Set([AI_VISION_MODEL, ...MODEL_CHAIN])], useImages: true });
    chains.push({ models: MODEL_CHAIN, useImages: false });
  } else {
    chains.push({ models: MODEL_CHAIN, useImages: false });
  }

  let lastError = new Error(AI_BUSY_ERROR);
  for (const chain of chains) {
    const sentMessages: GatewayMessage[] = chain.useImages
      ? messages
      : messages.map((m) =>
          typeof m.content === "string"
            ? m
            : { role: m.role, content: m.content.filter((p) => p.type === "text").map((p) => p.text).join("\n") },
        );
    for (const model of chain.models) {
      let tokens = maxTokens;
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(`${AI_BASE}/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${AI_KEY}` },
            body: JSON.stringify({
              model,
              messages: sentMessages,
              stream: false,
              temperature: 0.6,
              max_tokens: tokens,
              ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
            }),
            signal: controller.signal,
          });
          const raw = await res.text();
          if (!res.ok) {
            console.warn(`[ai] upstream HTTP ${res.status} (model: ${model})`);
            lastError = new Error(AI_BUSY_ERROR);
            break;
          }
          let data: any;
          try {
            data = JSON.parse(raw);
          } catch {
            console.warn(`[ai] unparsable upstream body (model: ${model})`);
            lastError = new Error(AI_BUSY_ERROR);
            break;
          }
          const { content, reasoning, finishReason } = extractReplyText(data);
          const reply = content.trim();
          if (reply) return { text: reply, imageDelivered: chain.useImages };
          const reasoningReply = reasoning.trim();
          if (reasoningReply) return { text: reasoningReply, imageDelivered: chain.useImages };
          if (finishReason === "length" && attempt === 0) {
            tokens = tokens * 2;
            continue;
          }
          lastError = new Error(AI_BUSY_ERROR);
          break;
        } catch (e: any) {
          console.warn(`[ai] upstream request failed (model: ${model}): ${e instanceof Error ? e.message : String(e)}`);
          lastError = new Error(AI_BUSY_ERROR);
          break;
        } finally {
          clearTimeout(timer);
        }
      }
    }
  }
  throw lastError;
}

export const SYSTEM_PROMPT = `Kamu adalah Bilhatestudyright, asisten AI di workspace Bilhatestudyright. Jawab dalam Bahasa Indonesia bila pengguna menulis Bahasa Indonesia. Ringkas, jelas, dan membantu untuk belajar, menulis, riset, dan coding. Gunakan markdown ringan bila perlu (teks tebal, kode inline, blok kode).`;
