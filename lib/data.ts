// Shared data ported from the original single-file source
// (legacy/index-original.html). Brand stays Bilhatestudyright.

export const FOUNDER_CONFIG = {
  initials: "BH",
  name: "Bilhatestudyright",
  role: "Founder & AI Developer",
  bio: "Pendiri sekaligus pengembang Bilhatestudyright yang membangun workspace AI berbasis gratis agar teknologi AI modern mudah diakses oleh siapa saja untuk belajar, menulis, riset, dan coding.",
  quotes: [
    "“Mengembangkan akses AI berbasis gratis yang cepat, rapi, dan mudah digunakan.”",
    "“Satu workspace minimalis untuk belajar, berkarya, dan mengeksplorasi berbagai model AI.”",
    "“Teknologi terbaik adalah yang terasa tenang dan benar-benar membantu setiap hari.”",
  ],
  socials: [
    { platform: "Instagram", handle: "@bilhatestudyright", url: "https://instagram.com/", icon: "ig" },
    { platform: "TikTok", handle: "@bilhatestudyright", url: "https://tiktok.com/", icon: "tt" },
    { platform: "YouTube", handle: "Bilhatestudyright", url: "https://youtube.com/", icon: "yt" },
    { platform: "X / Twitter", handle: "@bilhatestudyright", url: "https://x.com/", icon: "x" },
    { platform: "GitHub", handle: "github.com/bilhatestudyright", url: "https://github.com/", icon: "gh" },
    { platform: "Email", handle: "halo@bilhatestudyright.ai", url: "mailto:halo@bilhatestudyright.ai", icon: "mail" },
  ],
};

export type ModelStatus = "available" | "coming_soon";

export interface AiModel {
  id: string;
  name: string;
  provider: string;
  status: ModelStatus;
  tags: string[];
  desc: string;
}

// Verbatim catalog from the source file.
export const AI_MODELS: AiModel[] = [
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", provider: "Google", status: "available", tags: ["Gratis", "Multimodal"], desc: "Respons cepat dengan pemahaman teks, dokumen, dan foto yang luas" },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", provider: "Google", status: "available", tags: ["Gratis", "Cepat"], desc: "Model ringan untuk percakapan harian, ringkasan, dan tanya jawab instan" },
  { id: "deepseek-v3", name: "DeepSeek V3", provider: "DeepSeek", status: "available", tags: ["Gratis", "Coding"], desc: "Model open-weight andal untuk pemrograman, logika, dan penulisan" },
  { id: "deepseek-r1-free", name: "DeepSeek R1 Free", provider: "DeepSeek", status: "available", tags: ["Gratis", "Reasoning"], desc: "Penalaran bertahap gratis untuk analisis logika dan debugging" },
  { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI", status: "coming_soon", tags: ["Flagship", "Multimodal"], desc: "Model flagship multimodal untuk tugas kompleks tingkat lanjut" },
  { id: "gpt-4o-mini", name: "GPT-4o mini", provider: "OpenAI", status: "coming_soon", tags: ["Ringan", "Cepat"], desc: "Model hemat & responsif untuk produktivitas sehari-hari" },
  { id: "gpt-4.1", name: "GPT-4.1", provider: "OpenAI", status: "coming_soon", tags: ["Coding", "Konteks Luas"], desc: "Unggul untuk instruksi panjang dan rekayasa perangkat lunak" },
  { id: "o4-mini", name: "o4-mini", provider: "OpenAI", status: "coming_soon", tags: ["Reasoning"], desc: "Penalaran cepat untuk matematika dan pemecahan masalah bertahap" },
  { id: "o3", name: "o3", provider: "OpenAI", status: "coming_soon", tags: ["Deep Reasoning"], desc: "Penalaran mendalam untuk riset dan analisis sangat kompleks" },
  { id: "claude-3.7-sonnet", name: "Claude 3.7 Sonnet", provider: "Anthropic", status: "coming_soon", tags: ["Writing", "Coding"], desc: "Gaya bahasa natural & analisis kode presisi tinggi" },
  { id: "claude-4-opus", name: "Claude 4 Opus", provider: "Anthropic", status: "coming_soon", tags: ["Flagship"], desc: "Model kelas atas untuk riset mendalam & proyek skala besar" },
  { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", provider: "Google", status: "coming_soon", tags: ["Pro", "Konteks Besar"], desc: "Analisis dokumen besar dan penalaran multimodal tingkat lanjut" },
  { id: "grok-3", name: "Grok 3", provider: "xAI", status: "coming_soon", tags: ["Real-time"], desc: "Model percakapan cepat dengan analisis kontekstual" },
  { id: "llama-3.3-70b", name: "Llama 3.3 70B", provider: "Meta", status: "coming_soon", tags: ["Open Weights"], desc: "Model terbuka serbaguna untuk berbagai topik dan bahasa" },
  { id: "qwen-2.5-72b", name: "Qwen 2.5 72B", provider: "Alibaba", status: "coming_soon", tags: ["Multibahasa"], desc: "Kuat untuk bahasa Indonesia, matematika, dan analisis terstruktur" },
  { id: "mistral-large", name: "Mistral Large", provider: "Mistral", status: "coming_soon", tags: ["Ringkas"], desc: "Model efisien untuk penulisan dan dokumen profesional" },
];

// Source thinking levels (UI labels). Server whitelist maps these plus
// off/xhigh onto reasoning_effort — see lib/thinking.ts.
export const THINKING_LEVELS = [
  { id: "low", label: "Rendah", desc: "Respons cepat & langsung ke inti. Cocok untuk pertanyaan ringan." },
  { id: "medium", label: "Standar", desc: "Seimbang antara kecepatan dan ketelitian untuk kebutuhan harian." },
  { id: "high", label: "Tinggi", desc: "Analisis bertahap dan lebih dalam untuk coding serta pemecahan masalah." },
  { id: "max", label: "Maksimal", desc: "Penalaran menyeluruh dengan verifikasi ekstra untuk topik kompleks." },
] as const;

export type ThinkingId = (typeof THINKING_LEVELS)[number]["id"];

export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const MAX_TOTAL_SIZE = 50 * 1024 * 1024;
export const MAX_FILES = 8;

export const ALLOWED_EXT = [
  "pdf", "txt", "md", "json", "csv", "xlsx", "xls", "doc", "docx", "ppt", "pptx", "zip", "rar",
  "js", "ts", "py", "html", "css", "java", "cpp", "sql", "xml",
  "png", "jpg", "jpeg", "webp", "gif", "svg", "bmp",
];

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/plain", "text/markdown", "text/csv", "text/html", "text/css", "application/json",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip", "application/x-zip-compressed",
  "image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml",
]);

export const STORAGE_KEY = "bil_conversations_v2";
export const THEME_KEY = "bil_theme_v2";
export const MODEL_KEY = "bil_model_v2";
export const THINKING_KEY = "bil_thinking_v2";
export const ENDPOINT_KEY = "bil_endpoint_v2";
export const LOCAL_QUOTA = 5 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const k = 1024;
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const val = bytes / Math.pow(k, i);
  return (val >= 10 || i === 0 ? Math.round(val) : val.toFixed(1)) + " " + units[i];
}

export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function isImageName(name: string, type?: string): boolean {
  return (
    (!!type && type.startsWith("image/")) ||
    ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"].includes(extOf(name))
  );
}

export function escapeHTML(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c] as string));
}

// Faithful port of the source renderMarkdown (escape first, then code/bold/italic).
export function renderMarkdown(text: string): string {
  let s = escapeHTML(text);
  s = s.replace(/```([\s\S]*?)```/g, (_: string, code: string) =>
    "<pre><code>" + code.replace(/^\n/, "") + "</code></pre>");
  s = s.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return s;
}
