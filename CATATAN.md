# CATATAN port — item 123 (Ambtubas → Next.js)

Tanggal: 2026-12-14. Repo sumber: `zoldyck01-dev/Ambtubas-` (branch `main`,
satu commit `8ab4db2 "Add files via upload"`, satu file: `index (5) (1).html`, 192.734 byte). Repo kerja port ini: `malasahjagotwin/Ambtubas` (PUBLIC, collab repo).

## Status kolaborasi (terverifikasi, apa adanya)

Ada dua repo yang relevan — jangan dicampur:

1. **Repo sumber** `zoldyck01-dev/Ambtubas-` (single-file HTML asli). Akun pekerja `malasahjagotwin` **bukan** collaborator di sana:
   - `GET collaborators/malasahjagotwin/permission` → HTTP 403 `Must have push access to view collaborator permission.`
   - `GET user/repository_invitations` → `[]` (kosong — tidak ada undangan aktif)
   - `git push --dry-run` → `remote: Permission to zoldyck01-dev/Ambtubas-.git denied to malasahjagotwin.` + HTTP 403 (exit 128)
   Remote lama disimpan sebagai `upstream` sebatas referensi file sumber; tidak ada push ke sana.

2. **Repo kerja** `malasahjagotwin/Ambtubas` (PUBLIC) — dibuat di akun `malasahjagotwin` khusus sebagai repo kolaborasi port ini. Owner repo ini mengundang `zoldyck01-dev` sebagai collaborator *write* **hanya di repo ini** (invitation id **351665607**; status saat catatan ini ditulis: **menunggu diterima invitee** — belum terkonfirmasi accepted, dan tidak boleh diklaim sudah aktif). Tidak ada undangan lain yang dibuat oleh pekerjaan ini.

Seluruh port di-commit di branch `feat/nextjs-port` dan di-push ke repo kerja di atas (remote `origin`), lalu dibuka sebagai PR ke `main` repo tersebut. PAT milik owner yang dibagikan di chat TIDAK dipakai untuk push/PR/commit — hanya untuk read metadata. Semua commit atas nama `malasahjagotwin`.
## Keputusan porting

- **File HTML asli diarsipkan, tidak dihapus:**
  `index (5) (1).html` → `legacy/index-original.html` (byte-identik dengan
  sumber; alasan: referensi kesetiaan fitur + bukti asal-usul port tetap bisa
  diaudit owner tanpa membuka riwayat git).
- **Satu app App Router**, semua halaman hidup di dalam shell sidebar yang sama
  seperti sumber (bukan halaman-halaman terpisah tanpa chrome): `app/layout.tsx`
  memuat CSS, `components/Shell.tsx` adalah sidebar + topbar + modal + toast.
  Route: `/` chat, `/models`, `/lab`, `/usage`, `/docs`, `/status`, `/founder`.
- **CSS verbatim**: `app/globals.css` adalah blok `<style>` sumber persis
  (71.728 byte, termasuk token dark/light, layout sidebar, responsive 820px,
  reduced-motion). Tailwind sengaja tidak dipakai agar tidak ada drift visual.
- **Percakapan tetap localStorage tanpa DB** (model sumber). Kunci storage
  sama persis supaya riwayat pengguna lama ikut terbaca: `bil_conversations_v2`,
  `bil_theme_v2`, `bil_model_v2`, `bil_thinking_v2`, `bil_endpoint_v2`.
- **AI hanya lewat server route** `app/api/chat/route.ts` →
  `${AI_API_BASE}/chat/completions` (OpenAI-compatible), `stream: false`.
  Efek streaming sumber dipertahankan murni di client (`streamAssistantText`
  → state `streamText`, langkah `ceil(len/42)` per 18ms, cursor, hormati
  `prefers-reduced-motion`). Tidak ada SSE pura-pura.
- **Fallback chain model** (pola `lib/ai.ts` LarpWebApp, ditulis ulang —
  bukan copy massal): model env pertama (`AI_MODEL`, produksi
  `claude-fable-5.2`), lalu id polosnya bila berprefix, lalu `claude-fable-5.2`.
  Maks dua attempt per model; attempt kedua maks tokens 2× bila
  `finish_reason=length` (model reasoning bisa habis token saat berpikir).
- **Thinking whitelist server** `lib/thinking.ts`: `off/low/medium/high/xhigh`;
  `off` = field `reasoning_effort` tidak dikirim sama sekali; UI sumber
  `low/medium/high/max` dipetakan (`max` → `xhigh`); nilai tak dikenal →
  default `medium`. Ini satu-satunya tempat field itu dibangun.
- **Rate limit** per IP di `/api/chat`: 20 request/menit, in-memory
  best-effort (reset saat restart/instance baru — dicatat jujur, bukan janji
  presisi).
- **Status page** tetap diagnostik lokal seperti sumber (chat/catalog/storage
  dihitung di browser), ditambah probe baru ke `/api/status` untuk service
  endpoint bila tidak ada endpoint kustom tersimpan: melaporkan gateway
  terkonfigurasi atau belum, hanya boolean + hitungan katalog (tanpa key,
  tanpa nama model upstream).

## Mapping fitur sumber → implementasi

| Sumber (single-file) | Implementasi Next.js |
| --- | --- |
| Sidebar: brand, nav (Chat/Models/API Lab/Usage/Docs/Status/Founder), Recent, tema, hapus-semua, akun | `components/Shell.tsx` (Link antar-route, state percakapan+tema+model di shell) |
| Multi-conversation create/switch/rename/delete + judul otomatis ≤48 char | `app/(workspace)/page.tsx` (chat) + modal di Shell; `autoTitleFromMessage` → `autoTitle` |
| `AI_MODELS` (16 model, 4 available) + pemilih model topbar (search, grup, coming-soon toast) | `lib/data.ts` verbatim + menu di Shell; pilihan disimpan `bil_model_v2` |
| Katalog Model (filter pills + search + kartu per provider, badge Dipilih/Gratis/Coming Soon) | `app/(workspace)/models/page.tsx` |
| `THINKING_LEVELS` low/medium/high/max + menu berpikir | `lib/data.ts` + menu di chat; server whitelist di `lib/thinking.ts` |
| Lampiran: `ALLOWED_EXT/MIME`, `MAX_FILE_SIZE/TOTAL/FILES`, drag&drop, chip, lightbox, `compressImageToDataURL` (960px, q0.8) | Chat page (port fungsi yang sama); teks txt/md-family dibaca client → konteks server berlabel `[Dokumen: nama]` ≤24.000 char; gambar → `image_url` hanya bila `AI_VISION_MODEL` terisi, selain itu catatan jujur ditambahkan ke balasan |
| `renderMarkdown` (escape → pre/code/bold/italic) | `lib/data.ts` (port persis) |
| `streamAssistantText` + typing indicator | Chat page (`streamText` state, cursor `.stream-cursor`) |
| Welcome + 4 suggestion chips | Chat page (prompt suggestion mengisi composer, sama seperti sumber) |
| API Lab: diagram 4 tahap beranimasi, 3 tab kode (request/response/worker) + highlight + salin, statistik, 3 langkah, kartu endpoint (simpan/reset, badge Mode Lokal/Terhubung, `bil_endpoint_v2`) | `app/(workspace)/lab/page.tsx`; endpoint kustom tetap didukung chat (kosong = gateway `/api/chat` bawaan) |
| Founder: hero, kutipan berganti 4,2 dtk, grid sosial 6 akun | `app/(workspace)/founder/page.tsx` (`FOUNDER_CONFIG` verbatim) |
| Usage: 4 metrik, bar penyimpanan stacked, proporsi chat, top-5 percakapan, 4 FAQ accordion | `app/(workspace)/usage/page.tsx` (hitung dari localStorage, bar width langsung — animasi angka di sumber bersifat kosmetik dan tidak dipertahankan) |
| Docs: 9 topik, filter kategori, accordion + KV specs | `lib/docs.ts` (verbatim) + `app/(workspace)/docs/page.tsx` |
| Status: banner pulse, 4 layanan (chat/catalog/endpoint/storage), re-check tiap 5 dtk, "x lalu" | `app/(workspace)/status/page.tsx` (+ probe `/api/status` untuk endpoint bawaan) |
| Tema dark/light (`data-theme`, `bil_theme_v2`) | Shell (`toggleTheme`, atribut di `<html>`) |
| Toast, modal rename/delete/hapus-semua, sidebar mobile + overlay | Shell + chat page (kelas CSS asli `.modal/.modal-box/.field`) |
| `AIService` (endpoint null → pesan "belum dikonfigurasi") | Digantikan gateway server sungguhan; tanpa `AI_API_KEY` server menjawab pesan konfigurasi berbahasa Indonesia (HTTP 503), bukan balasan AI palsu |

## Yang berubah sadar (bukan hilang diam-diam)

- **Nama model di meta balasan**: sumber menampilkan model katalog terpilih
  (mis. "Gemini 2.5 Flash · Berpikir: Standar"). Port mempertahankan label UI
  itu, tetapi model upstream nyata adalah model env pertama gateway — label
  katalog adalah label antarmuka, bukan klaim model yang menjawab. (Di PR
  publik cukup ditulis "model env pertama menjawab".)
- **Pesan "(lampiran)"** tanpa teks tetap sama; lampiran dokumen non-teks
  (PDF/DOCX/XLSX/ZIP/Office) hanya tampil sebagai chip/lampiran di UI —
  isinya TIDAK diekstrak (sumber juga tidak pernah mengekstrak; dulu pun
  hanya nama file yang dikirim sebagai `[Lampiran: ...]`).
- Body request ke gateway server memakai field `thinkingLevel` **dan**
  `reasoningEffort` (kompatibilitas dengan endpoint/penyimpanan sumber);
  server menormalkan keduanya lewat whitelist yang sama.

## File berubah (terhadap `main` sumber)

Baru (port): `package.json`, `package-lock.json`, `next.config.mjs`,
`tsconfig.json`, `.eslintrc.json`, `.gitignore`, `.env.example`,
`app/layout.tsx`, `app/globals.css`, `app/api/chat/route.ts`,
`app/api/models/route.ts`, `app/api/status/route.ts`,
`app/(workspace)/layout.tsx`, `app/(workspace)/page.tsx`,
`app/(workspace)/models/page.tsx`, `app/(workspace)/lab/page.tsx`,
`app/(workspace)/usage/page.tsx`, `app/(workspace)/docs/page.tsx`,
`app/(workspace)/status/page.tsx`, `app/(workspace)/founder/page.tsx`,
`components/Shell.tsx`, `components/Accordion.tsx`, `lib/data.ts`,
`lib/docs.ts`, `lib/thinking.ts`, `lib/ai.ts`, `README.md`, `CATATAN.md` (ini).

Pindah nama (isi identik): `index (5) (1).html` → `legacy/index-original.html`.

Tidak disentuh: tidak ada file sumber lain (repo sumber hanya berisi satu
file HTML tersebut).

## Yang belum terverifikasi + kenapa

- **Live completion AI**: membutuhkan `AI_API_KEY` gateway di `.env.local`
  Bilrouter. Bila key belum tersedia di mesin ini, verifikasi live belum
  dilakukan — hanya path terkonfigurasi/tidak-terkonfigurasi yang teruji
  (detail hasil ada di laporan item). Key tidak pernah ditulis di repo/dokumen.
- **Status penerimaan undangan kolaborasi**: invitation 351665607 ke `zoldyck01-dev` di repo kerja masih *pending* saat catatan ini ditulis. PR port tidak bergantung pada itu (PR dibuka dari branch akun owner repo), tetapi kolaborasi dua-arah baru benar-benar aktif setelah invitee menerima.
- **Screenshot**: disimpan di `screenshots/item123/` (workspace kosong,
  percakapan berisi balasan, katalog, halaman lain; 1440px + 390px). Bila
  repo menolak biner besar, folder itu boleh tidak ikut ter-commit — lokasinya
  tetap dicatat di sini.
