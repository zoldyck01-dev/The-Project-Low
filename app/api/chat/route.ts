import { NextRequest, NextResponse } from "next/server";
import { callChat, isAiConfigured, AI_NOT_CONFIGURED, SYSTEM_PROMPT, type GatewayMessage } from "@/lib/ai";
import { resolveThinkingLevel } from "@/lib/thinking";

// Best-effort per-IP rate limit (in-memory; resets on restart / per instance).
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || now > b.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  b.count += 1;
  return b.count > MAX_PER_WINDOW;
}

const DOC_TEXT_LIMIT = 24_000;
const TEXT_EXT = new Set(["txt", "md", "json", "csv", "js", "ts", "py", "html", "css", "java", "cpp", "sql", "xml"]);

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

interface IncomingAttachment {
  name: string;
  type?: string;
  size?: number;
  /** data URL (images) or extracted text content (documents) from the client */
  dataUrl?: string;
  text?: string;
}

function isImageAtt(a: IncomingAttachment): boolean {
  return (
    (a.type || "").startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"].includes(extOf(a.name || ""))
  );
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi." },
      { status: 429 },
    );
  }
  if (!isAiConfigured()) {
    return NextResponse.json({ error: AI_NOT_CONFIGURED }, { status: 503 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Badan permintaan tidak valid." }, { status: 400 });
  }

  const rawMessages: { role?: string; content?: string; attachments?: IncomingAttachment[] }[] =
    Array.isArray(body?.messages) ? body.messages : [];
  const thinking = resolveThinkingLevel(body?.thinkingLevel ?? body?.reasoningEffort);

  // Build gateway messages. Document text (client-extracted for txt/md-family)
  // becomes labelled context; images become image_url parts ONLY on the
  // vision path in lib/ai.ts — otherwise we attach an honest note instead of
  // pretending the model saw them.
  const gateway: GatewayMessage[] = [{ role: "system", content: SYSTEM_PROMPT }];
  const imageParts: { type: "image_url"; image_url: { url: string } }[] = [];
  let imageNoteNeeded = false;

  for (const m of rawMessages.slice(-30)) {
    const role = m.role === "assistant" ? "assistant" : "user";
    let text = String(m.content || "");
    const atts = Array.isArray(m.attachments) ? m.attachments : [];
    for (const a of atts.slice(0, 8)) {
      const name = String(a.name || "lampiran");
      if (isImageAtt(a)) {
        if (a.dataUrl && a.dataUrl.startsWith("data:image/")) {
          imageParts.push({ type: "image_url", image_url: { url: a.dataUrl } });
        } else {
          imageNoteNeeded = true;
        }
        text += `\n\n[Lampiran gambar: ${name}]`;
      } else if (a.text) {
        text += `\n\n[Dokumen: ${name}]\n${String(a.text).slice(0, DOC_TEXT_LIMIT)}`;
      } else if (TEXT_EXT.has(extOf(name))) {
        text += `\n\n[Dokumen: ${name} — isi tidak ikut terkirim]`;
      } else {
        text += `\n\n[Lampiran: ${name}]`;
      }
    }
    gateway.push({ role, content: text });
  }

  // Attach images to the last user turn (vision path only; lib/ai.ts falls
  // back to text-only if the upstream rejects them).
  const hasImages = imageParts.length > 0;
  if (hasImages) {
    for (let i = gateway.length - 1; i >= 0; i--) {
      if (gateway[i].role === "user") {
        const cur = gateway[i].content;
        const textPart = typeof cur === "string" ? cur : cur.filter((p) => p.type === "text").map((p) => p.text).join("\n");
        gateway[i] = { role: "user", content: [{ type: "text", text: textPart }, ...imageParts] };
        break;
      }
    }
  }
  if (imageNoteNeeded && !hasImages) {
    // Images exist but none were sendable — the last user text already carries
    // the [Lampiran gambar: ...] label; the reply note below tells the truth.
  }

  try {
    const { text, imageDelivered } = await callChat(gateway, { thinkingLevel: thinking, hasImages });
    let content = text;
    if (hasImages && !imageDelivered) {
      content +=
        "\n\n_Catatan: gambar lampiran tidak dapat dikirim ke model pada percakapan ini, jadi saya hanya membaca teks pesannya. Atur AI_VISION_MODEL di server untuk mengaktifkan pengiriman gambar._";
    } else if (attsHaveImages(rawMessages) && !hasImages) {
      content +=
        "\n\n_Catatan: gambar lampiran tidak dikirim ke model (belum ada model vision terkonfigurasi), jadi saya hanya membaca teks pesannya._";
    }
    return NextResponse.json({ content, thinkingLevel: thinking, imageDelivered });
  } catch (err: any) {
    const msg = err instanceof Error ? err.message : "Layanan AI sedang sibuk. Silakan coba lagi.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}

function attsHaveImages(messages: { attachments?: IncomingAttachment[] }[]): boolean {
  return messages.some((m) => (m.attachments || []).some((a) => isImageAtt(a)));
}
